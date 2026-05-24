import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, AlertTriangle, Info, XCircle, ArrowRight, RefreshCw, CheckCircle2, Trash2, Search } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

interface Alert {
  id: string;
  machine_id: string;
  severity: 'critical' | 'warning' | 'info';
  message: string;
  timestamp: string;
  acknowledged?: boolean;
}

// Generate real alerts from machine data and diagnostics
const generateAlerts = (machines: any[]): Alert[] => {
  const allAlerts: Alert[] = [];

  machines.forEach((m) => {
    const score = m.health_score ?? 100;
    const sysId = m.system_id || 'Unknown';
    const cleanId = sysId.replace('.csv', '');

    // 1. Logic-based health alerts
    if (score < 60) {
      allAlerts.push({
        id: `${sysId}-health-crit`,
        machine_id: sysId,
        severity: 'critical',
        message: `SYSTEM CRITICAL: ${cleanId} health is at ${score.toFixed(1)}%. Immediate intervention required.`,
        timestamp: m.created_at || new Date().toISOString(),
      });
    } else if (score < 80) {
      allAlerts.push({
        id: `${sysId}-health-warn`,
        machine_id: sysId,
        severity: 'warning',
        message: `DEGRADATION ALERT: ${cleanId} health dropped to ${score.toFixed(1)}%. Schedule inspection.`,
        timestamp: m.created_at || new Date().toISOString(),
      });
    }

    // 2. Diagnostic-based alerts (from embedded diagnostics)
    if (m.diagnostics && Array.from(m.diagnostics).length > 0) {
      const diags = Array.from(m.diagnostics as any);
      // Count everything including telemetry as requested
      const validDiags = diags.filter((d: any) => d && d.component !== '__TELEMETRY_DATA__');
      
      validDiags.forEach((diag: any, idx: number) => {
        allAlerts.push({
          id: `${sysId}-diag-${idx}`,
          machine_id: sysId,
          severity: diag.severity?.toLowerCase() as any || 'info',
          message: `${diag.component}: ${diag.problem}`,
          timestamp: m.created_at || new Date().toISOString(),
        });
      });
    }
  });

  return allAlerts.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
};

export default function AlertScreen() {
  const { t, theme } = useAppContext();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');  // Search for alerts

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';

  const getToken = () => getStoredAccessToken();

  const fetchAlerts = async () => {
    setLoading(true);
    
    // Add timeout to prevent infinite loading
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      const token = getToken();
      if (!token) {
        console.error('No auth token found');
        setAlerts([]);
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE}/api/machines`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (!res.ok) {
        console.error('Failed to fetch machines:', res.status, res.statusText);
        setAlerts([]);
        setLoading(false);
        return;
      }

      const data = await res.json();
      const machines = data.machines || [];
      const generated = generateAlerts(machines);

      setAlerts(generated);
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.error('Request timed out after 10 seconds');
      } else {
        console.error('Error fetching alerts:', err);
      }
      // Don't clear alerts on error so user can still see cached ones
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  useEffect(() => { fetchAlerts(); }, []);

  const handleDeleteReport = async (machineId: string) => {
    if (!window.confirm('Are you sure you want to delete this machine and all its telemetry?')) return;

    // Optimistic UI update
    setAlerts(prev => prev.filter(a => a.machine_id !== machineId));

    try {
      const res = await fetch(`${API_BASE}/delete_report/${encodeURIComponent(machineId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) {
        alert('Failed to delete from server.');
        fetchAlerts(); // Rollback
      }
    } catch (e) {
      console.error(e);
      fetchAlerts(); // Rollback
    }
  };

  const severityConfig = {
    critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.25)', icon: <XCircle size={18} />, label: t('critical') },
    warning: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)', icon: <AlertTriangle size={18} />, label: t('warning') },
    info: { color: '#06b6d4', bg: 'rgba(6,182,212,0.1)', border: 'rgba(6,182,212,0.25)', icon: <Info size={18} />, label: t('info') },
  };

  // Filter alerts by severity and search query
  const filtered = alerts.filter(a => {
    const matchesFilter = filter === 'all' || a.severity === filter;
    const matchesSearch = !searchQuery || 
      a.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.machine_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.severity.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });
  const counts = { critical: alerts.filter(a => a.severity === 'critical').length, warning: alerts.filter(a => a.severity === 'warning').length, info: alerts.filter(a => a.severity === 'info').length };

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-600 to-orange-600 flex items-center justify-center shadow-lg">
            <Bell size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black" style={{ color: textPrimary }}>{t('alerts_title')}</h1>
            <p className="text-sm" style={{ color: textMuted }}>{t('alert_notifications')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search for alerts */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_alerts') || 'Search alerts...'}
              className="pl-9 pr-8 py-2 rounded-xl text-sm outline-none w-56"
              style={{
                background: cardBg,
                border: `1px solid ${cardBorder}`,
                color: textPrimary,
              }}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: textMuted }} />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444' }}
              >
                ×
              </button>
            )}
          </div>
          <button
            onClick={fetchAlerts}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-all hover:bg-purple-500/10"
            style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa' }}
          >
            <RefreshCw size={14} />{t('refresh')}
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {(['critical', 'warning', 'info'] as const).map(s => {
          const cfg = severityConfig[s];
          return (
            <div key={s} className="rounded-2xl premium-card p-4 text-center cursor-pointer" style={{ background: cardBg, border: `1px solid ${cardBorder}` }} onClick={() => setFilter(filter === s ? 'all' : s)}>
              <div className="text-2xl font-black mb-1" style={{ color: cfg.color }}>{counts[s]}</div>
              <div className="text-xs font-semibold" style={{ color: textMuted }}>{cfg.label}</div>
            </div>
          );
        })}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {(['all', 'critical', 'warning', 'info'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-4 py-1.5 rounded-full text-xs font-semibold capitalize transition-all"
            style={filter === f
              ? { background: 'rgba(139,92,246,0.25)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.5)' }
              : { background: cardBg, color: textMuted, border: `1px solid ${cardBorder}` }
            }
          >
            {f === 'all' ? 'All' : severityConfig[f].label}
          </button>
        ))}
      </div>

      {/* Alert list */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <InlineLoader text={t('loading')} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-48 gap-4">
          <CheckCircle2 size={48} className="opacity-20" style={{ color: '#10b981' }} />
          <p style={{ color: textMuted }}>{t('no_alerts')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(alert => {
            const cfg = severityConfig[alert.severity];
            const isAck = acknowledged.has(alert.id);
            return (
              <div
                key={alert.id}
                className={`rounded-2xl p-5 flex items-start gap-4 transition-all duration-500 premium-card ${alert.severity === 'critical' && !isAck ? 'critical-pulse' : ''}`}
                style={{
                  background: isAck ? cardBg : `linear-gradient(135deg, ${cfg.bg}, rgba(0,0,0,0.2))`,
                  borderColor: isAck ? cardBorder : cfg.color,
                  opacity: isAck ? 0.85 : 1,
                  boxShadow: !isAck && alert.severity === 'critical' ? `0 0 20px ${cfg.color}30` : 'none'
                }}
              >
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color }}>
                  {cfg.icon}
                </div>
                <div
                  onClick={() => navigate(`/device/${alert.machine_id}`)}
                  className="flex-1 min-w-0 cursor-pointer group"
                >
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${alert.severity === 'critical' ? 'neon-text-red' : ''}`} style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>{cfg.label}</span>
                    {isAck && <span className="text-[10px] font-black bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/30">✓ PROCESSED</span>}
                    <span className="text-xs font-bold text-white group-hover:text-purple-400 transition-colors">{alert.machine_id?.replace('.csv', '')}</span>
                    <span className="text-[10px] opacity-60" style={{ color: textMuted }}>
                      {new Date(alert.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold leading-relaxed" style={{ color: textPrimary }}>{alert.message}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => { const s = new Set(acknowledged); s.has(alert.id) ? s.delete(alert.id) : s.add(alert.id); setAcknowledged(s); }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    style={isAck
                      ? { background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }
                      : { background: cardBg, color: textMuted, border: `1px solid ${cardBorder}` }
                    }
                  >
                    {isAck ? '✓ Ack' : t('view_details_btn')}
                  </button>
                  <button
                    onClick={() => handleDeleteReport(alert.machine_id)}
                    className="p-2 transition-all hover:bg-red-500/20 text-red-400 rounded-lg border border-transparent hover:border-red-500/30"
                    title="Delete Machine"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
