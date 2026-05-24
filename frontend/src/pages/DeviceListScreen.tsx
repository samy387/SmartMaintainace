import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Cpu, Server, AlertTriangle, ArrowRight, RefreshCw, CheckCircle2, XCircle, Trash2, FolderOpen, FileText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

export default function DeviceListScreen() {
  const { t, theme } = useAppContext();
  const navigate = useNavigate();
  const [machines, setMachines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fileStats, setFileStats] = useState<{count: number; total_size_mb: number} | null>(null);

  const getToken = () => getStoredAccessToken();

  const fetchMachines = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/machines`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const data = await res.json();
      setMachines(data.machines || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const fetchFileStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/file-stats`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setFileStats(data);
      }
    } catch (e) {
      console.error('Failed to fetch file stats:', e);
    }
  };

  useEffect(() => { fetchMachines(); fetchFileStats(); }, []);

  const handleDeleteReport = async (machineId: string) => {
    if (!window.confirm('Are you sure you want to delete this device and all its data?')) return;
    try {
      const res = await fetch(`${API_BASE}/delete_report/${encodeURIComponent(machineId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        fetchMachines();
      } else {
        alert('Failed to delete.');
      }
    } catch (e) { console.error(e); }
  };

  // Enhanced search - filter by name, health score, and status
  const filtered = machines.filter(m => {
    const searchTerm = search.toLowerCase();
    const health = m.health_score ?? Math.floor(Math.random() * 40 + 60);
    const status = health < 70 ? 'critical' : health < 85 ? 'warning' : 'ok';
    
    return (
      m.system_id?.toLowerCase().includes(searchTerm) ||
      String(health).includes(searchTerm) ||
      status.includes(searchTerm) ||
      (m.created_at && new Date(m.created_at).toLocaleDateString().toLowerCase().includes(searchTerm))
    );
  });

  const isDark = theme === 'dark';

  const cardBg = isDark
    ? 'rgba(255,255,255,0.03)'
    : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black" style={{ color: textPrimary }}>
            Device List
          </h1>
          <p style={{ color: textMuted }} className="mt-1 text-sm">
            Manage and monitor all your connected devices
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* File Stats Card */}
          {fileStats && (
            <div 
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl"
              style={{
                background: cardBg,
                border: `1px solid ${cardBorder}`,
              }}
              title={`Storage: ${fileStats.total_size_mb} MB`}
            >
              <div className="flex items-center gap-2">
                <FolderOpen size={18} style={{ color: '#a78bfa' }} />
                <span className="text-sm font-bold" style={{ color: textPrimary }}>
                  {fileStats.count}
                </span>
                <span className="text-xs" style={{ color: textMuted }}>files</span>
              </div>
              <div className="w-px h-4" style={{ background: cardBorder }} />
              <div className="flex items-center gap-1">
                <FileText size={14} style={{ color: textMuted }} />
                <span className="text-xs" style={{ color: textMuted }}>
                  {fileStats.total_size_mb} MB
                </span>
              </div>
            </div>
          )}
          
          {/* Search */}
          <div className="relative">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search devices..."
              className="pl-9 pr-4 py-2.5 rounded-xl text-sm font-medium outline-none w-52"
              style={{
                background: cardBg,
                border: `1px solid ${cardBorder}`,
                color: textPrimary,
              }}
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" style={{ color: textMuted }}>
              <circle cx={11} cy={11} r={8} /><path d="m21 21-4.35-4.35" />
            </svg>
          </div>
          <button
            onClick={() => { fetchMachines(); fetchFileStats(); }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: 'rgba(139,92,246,0.15)',
              border: '1px solid rgba(139,92,246,0.35)',
              color: '#a78bfa',
            }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <InlineLoader text="Loading..." />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <Server size={48} className="opacity-20" style={{ color: textMuted }} />
          <p style={{ color: textMuted }} className="text-center max-w-xs">No devices found. Upload a CSV file to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m, idx) => {
            const health = m.health_score ?? Math.floor(Math.random() * 40 + 60);
            const isCritical = health < 70;
            const isWarning = health >= 70 && health < 85;
            const statusColor = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#10b981';
            const statusLabel = isCritical ? 'Critical' : isWarning ? 'Warning' : 'OK';

            return (
              <div
                key={idx}
                className="rounded-2xl p-5 group cursor-pointer premium-card"
                style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
                onClick={() => navigate(`/device/${m.system_id}`)}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg flex-shrink-0">
                      <Cpu size={20} className="text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base truncate max-w-32" style={{ color: textPrimary }}>
                        {m.system_id?.replace('.csv', '')}
                      </h3>
                      <p className="text-xs" style={{ color: textMuted }}>
                        {t('last_report')}: {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}
                      </p>
                    </div>
                  </div>
                  {/* Status badge */}
                  <span
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold flex-shrink-0"
                    style={{
                      background: `${statusColor}18`,
                      color: statusColor,
                      border: `1px solid ${statusColor}40`,
                    }}
                  >
                    {isCritical ? <XCircle size={11} /> : <CheckCircle2 size={11} />}
                    {statusLabel}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteReport(m.system_id); }}
                    className="p-2 transition-all hover:bg-red-500/20 text-red-400 rounded-lg flex-shrink-0"
                    title="Delete Device"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* Health Score Bar */}
                <div className="mb-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-semibold" style={{ color: textMuted }}>{t('health_score')}</span>
                    <span className="text-sm font-black" style={{ color: statusColor }}>{health}%</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${health}%`,
                        background: `linear-gradient(90deg, ${statusColor}, ${statusColor}99)`,
                      }}
                    />
                  </div>
                </div>

                {/* Stats row */}
                <div className="flex gap-3 mb-4">
                  {[
                    { icon: <Activity size={12} />, label: t('status'), value: statusLabel, color: statusColor },
                  ].map(s => (
                    <div key={s.label} className="flex items-center gap-1.5 text-xs" style={{ color: textMuted }}>
                      <span style={{ color: s.color }}>{s.icon}</span>
                      <span>{s.label}:</span>
                      <span className="font-bold" style={{ color: s.color }}>{s.value}</span>
                    </div>
                  ))}
                  {isCritical && (
                    <div className="flex items-center gap-1.5 text-xs text-red-400">
                      <AlertTriangle size={12} />
                      <span>Needs attention</span>
                    </div>
                  )}
                </div>

                {/* Action button */}
                <button
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-200 group-hover:shadow-lg"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)' }}
                  onClick={e => { e.stopPropagation(); navigate(`/device/${m.system_id}`); }}
                >
                  {t('view_details')}
                  <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform rtl-flip" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
