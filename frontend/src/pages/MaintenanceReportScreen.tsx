import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Download, RefreshCw, Calendar, AlertTriangle, ChevronRight, CheckCircle2, Trash2, Search } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

export default function MaintenanceReportScreen() {
  const { t, theme } = useAppContext();
  const navigate = useNavigate();
  const [reports, setReports] = useState<any[]>([]);
  const [machines, setMachines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');  // Search for machines/reports

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';

  const getToken = () => getStoredAccessToken();

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Fetch machines list
      const machRes = await fetch(`${API_BASE}/api/machines`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (machRes.ok) {
        const d = await machRes.json();
        setMachines(d.machines || []);
      }

      // Fetch reports for first machine or all
      const repRes = await fetch(`${API_BASE}/get_reports/all`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (repRes.ok) {
        const data = await repRes.json();
        setReports(data.reports || []);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const handleDeleteReport = async (machineId: string) => {
    if (!window.confirm('Are you sure you want to delete this report and all its associated data?')) return;
    try {
      const res = await fetch(`${API_BASE}/delete_report/${encodeURIComponent(machineId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        fetchAll();
      } else {
        alert('Failed to delete.');
      }
    } catch (e) { console.error(e); }
  };

  const handleGenerateReport = async (machineId: string) => {
    setGenerating(machineId);
    try {
      // Trigger report generation via prediction endpoint
      const res = await fetch(`${API_BASE}/get_reports/${machineId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reports?.length > 0) {
          setReports(prev => [...data.reports, ...prev.filter(r => r.system_id !== machineId)]);
        }
        alert(t('report_generated'));
      }
    } catch (e) {
      console.error(e);
    }
    setGenerating(null);
  };

  // Filter machines and reports based on search query
  const filteredMachines = searchQuery
    ? machines.filter(m => 
        m.system_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.created_at?.includes(searchQuery)
      )
    : machines;

  const filteredReports = searchQuery
    ? reports.filter(r => 
        r.system_id?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.created_at?.includes(searchQuery) ||
        r.diagnostics?.some((d: any) => 
          d.component?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          d.problem?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      )
    : reports;

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center shadow-lg">
            <FileText size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black" style={{ color: textPrimary }}>{t('reports_title')}</h1>
            <p className="text-sm" style={{ color: textMuted }}>{t('view_download_report')}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search for reports */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('search_reports') || 'Search reports...'}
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
            onClick={fetchAll}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold"
            style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa' }}
          >
            <RefreshCw size={14} />{t('refresh')}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <InlineLoader text={t('loading')} />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Machines — generate reports */}
          {filteredMachines.length > 0 && (
            <div>
              <h2 className="text-base font-bold mb-4" style={{ color: textPrimary }}>
                {t('generate_report')} {searchQuery && `(${filteredMachines.length})`}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMachines.map((m, i) => (
                  <div
                    key={i}
                    className="rounded-2xl p-5 premium-card flex flex-col gap-3"
                    style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-md flex-shrink-0">
                        <FileText size={18} className="text-white" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm truncate" style={{ color: textPrimary }}>{m.system_id?.replace('.csv','')}</h3>
                        <p className="text-xs" style={{ color: textMuted }}>
                          {m.created_at ? new Date(m.created_at).toLocaleDateString() : '—'}
                        </p>
                      </div>
                    </div>
                    <button
                      disabled={generating === m.system_id}
                      onClick={() => handleGenerateReport(m.system_id)}
                      className="flex items-center justify-center gap-2 w-full py-2 rounded-xl text-sm font-bold text-white transition-all disabled:opacity-60"
                      style={{ background: 'linear-gradient(135deg, #2563eb, #06b6d4)' }}
                    >
                      {generating === m.system_id
                        ? <><div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />{t('loading')}</>
                        : <><RefreshCw size={14} />{t('generate_report')}</>
                      }
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reports list */}
          <div>
            <h2 className="text-base font-bold mb-4" style={{ color: textPrimary }}>
              {t('maintenance_reports')} {searchQuery && `(${filteredReports.length})`}
            </h2>
            {filteredReports.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 gap-4 rounded-2xl" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                <FileText size={48} className="opacity-20" style={{ color: textMuted }} />
                <p style={{ color: textMuted }}>{t('no_reports')}</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReports.map((r, i) => {
                  const hasCritical = r.diagnostics?.some((d: any) => d.severity?.includes('CRITICAL'));
                  return (
                    <div
                      key={i}
                      className="rounded-2xl p-5 premium-card flex flex-col md:flex-row md:items-center gap-4"
                      style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
                    >
                      {/* Icon & title */}
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${hasCritical ? 'bg-red-500/15' : 'bg-emerald-500/15'}`}>
                          {hasCritical
                            ? <AlertTriangle size={20} className="text-red-400" />
                            : <CheckCircle2 size={20} className="text-emerald-400" />
                          }
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-sm truncate" style={{ color: textPrimary }}>
                            {r.system_id?.replace('.csv','') || `Report #${i + 1}`}
                          </h3>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="flex items-center gap-1 text-xs" style={{ color: textMuted }}>
                              <Calendar size={11} />
                              {r.created_at ? new Date(r.created_at).toLocaleString() : '—'}
                            </span>
                            {hasCritical && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/25">
                                {t('critical')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Diagnostics summary */}
                      {r.diagnostics && r.diagnostics.some(d => d.component !== '__TELEMETRY_DATA__') && (
                        <div className="text-xs" style={{ color: textMuted }}>
                          {r.diagnostics.filter(d => d.component !== '__TELEMETRY_DATA__').length} {t('diagnostics')} found
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {r.pdf_url && (
                          <button
                            onClick={() => window.open(r.pdf_url, '_blank')}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold text-white"
                            style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}
                          >
                            <Download size={14} />
                            {t('download_report')}
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/device/${r.system_id}`)}
                          className="flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-semibold"
                          style={{ background: cardBg, color: textMuted, border: `1px solid ${cardBorder}` }}
                        >
                          {t('view_details_btn')}
                          <ChevronRight size={14} className="rtl-flip" />
                        </button>
                        <button
                          onClick={() => handleDeleteReport(r.system_id)}
                          className="p-2 transition-all hover:bg-red-500/20 text-red-400 rounded-xl border border-transparent hover:border-red-500/30"
                          title="Delete Report"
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
        </div>
      )}
    </div>
  );
}
