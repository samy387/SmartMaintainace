import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, Upload, Activity, AlertCircle, ArrowLeft, Cpu, ArrowRight } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

export default function MachineDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, theme } = useAppContext();
  const [predictions, setPredictions] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';
  const gridStroke = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.07)';
  const axisStroke = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)';
  const tooltipBg = isDark ? '#1e293b' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';

  useEffect(() => {
    const fetchMachineData = async () => {
      const token = getStoredAccessToken();
      try {
        const predRes = await fetch(`${API_BASE}/get_predictions/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (predRes.ok) {
          const predData = await predRes.json();
          setPredictions(predData.data || []);
        }

        const repRes = await fetch(`${API_BASE}/get_reports/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (repRes.ok) {
          const repData = await repRes.json();
          setReports(repData.reports || []);
        }
      } catch (e) {
        console.error("Polling error", e);
      }
      setLoading(false);
    };

    fetchMachineData();
    const intervalId = setInterval(fetchMachineData, 5000);
    return () => clearInterval(intervalId);
  }, [id]);

  const handleUpload = async (file) => {
    const token = getStoredAccessToken();
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch(`${API_BASE}/process_data`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        alert("Processing successful! Refreshing...");
        window.location.reload();
      } else {
        const data = await res.json();
        alert("Error: " + (data.detail || data.message));
      }
    } catch (e) {
      alert("Upload error: " + e.message);
    }
  };

  const currentReport = reports.length > 0 ? reports[0] : null;

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 rounded-2xl p-5 premium-card"
        style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/devices')} className="w-10 h-10 rounded-xl flex items-center justify-center transition hover:scale-105" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', border: `1px solid ${cardBorder}` }}>
            <ArrowLeft size={18} style={{ color: textPrimary }} className="rtl-flip" />
          </button>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg">
            <Cpu size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black" style={{ color: textPrimary }}>{t('device_details')}: {id?.replace('.csv', '')}</h1>
            <p className="text-xs" style={{ color: textMuted }}>{t('health_trends')}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* View sensor data button */}
          <button
            onClick={() => navigate(`/device/${id}/sensors`)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition hover:scale-105"
            style={{ background: 'linear-gradient(135deg, #0ea5e9, #06b6d4)', boxShadow: '0 4px 15px rgba(14,165,233,0.3)' }}
          >
            <Activity size={15} />
            {t('view_sensor_data')}
            <ArrowRight size={14} className="rtl-flip" />
          </button>

          {/* Upload CSV */}
          <input type="file" accept=".csv" onChange={(e) => e.target.files[0] && handleUpload(e.target.files[0])} className="hidden" id="csv-upload-md" />
          <label htmlFor="csv-upload-md" className="flex items-center gap-2 px-4 py-2.5 rounded-xl cursor-pointer text-sm font-bold text-white transition hover:scale-105"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)', boxShadow: '0 4px 15px rgba(124,58,237,0.3)' }}>
            <Upload size={15} />
            {t('upload_csv')}
          </label>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <InlineLoader text={t('loading')} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Health chart */}
            <div className="rounded-2xl p-6 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
              <h2 className="text-lg font-bold mb-4" style={{ color: textPrimary }}>{t('health_trends')}</h2>
              {predictions.length > 0 ? (
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={predictions}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="timestamp" stroke={axisStroke} tick={{ fontSize: 11 }} textAnchor="end" />
                      <YAxis stroke={axisStroke} domain={[0, 100]} />
                      <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: textPrimary, borderRadius: 8 }} />
                      <Area type="monotone" dataKey="health_score" stroke="#8b5cf6" fill="url(#colorScore)" name={t('health_score_label')} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p style={{ color: textMuted }}>{t('no_chart_data')}</p>
              )}
            </div>

            {/* Diagnostics */}
            {currentReport && currentReport.diagnostics && (
              <div className="rounded-2xl p-6 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                <h2 className="text-lg font-bold mb-4" style={{ color: textPrimary }}>{t('latest_diagnostics')}</h2>
                <div className="space-y-4">
                  {currentReport.diagnostics.map((diag, i) => (
                    <div key={i} className="p-4 rounded-xl border-l-4" style={{
                      background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
                      borderLeftColor: diag.severity.includes('CRITICAL') ? '#ef4444' : diag.severity.includes('WARNING') ? '#f59e0b' : '#10b981'
                    }}>
                      <h3 className="font-bold text-sm flex items-center gap-2" style={{ color: textPrimary }}>
                        <AlertCircle size={15} />{diag.component} — {diag.severity}
                      </h3>
                      <p className="text-sm mt-2" style={{ color: textMuted }}>
                        <strong style={{ color: textPrimary }}>{t('root_problem')}:</strong> {diag.problem}
                      </p>
                      <div className="mt-2 text-sm" style={{ color: textMuted }}>
                        <strong style={{ color: textPrimary }}>{t('solutions')}:</strong>
                        <ul className="list-disc pl-5 mt-1 space-y-1">
                          {diag.solutions.map((s, idx) => <li key={idx}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar column */}
          <div className="lg:col-span-1 space-y-5">
            {/* Current health */}
            <div className="rounded-2xl p-6 text-center premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
              <p className="text-sm font-semibold mb-2" style={{ color: textMuted }}>{t('current_health')}</p>
              <div className="text-5xl font-black my-3" style={{ color: currentReport?.diagnostics?.find((d: any) => d.severity.includes('CRITICAL')) ? '#ef4444' : '#10b981' }}>
                {currentReport ? (currentReport.diagnostics?.find((d: any) => d.severity.includes('CRITICAL')) ? t('critical') : 'OK') : '—'}
              </div>
            </div>

            {/* Navigation cards */}
            <div className="rounded-2xl p-5 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
              <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: textMuted }}>Navigate</p>
              <div className="space-y-2">
                <button onClick={() => navigate(`/device/${id}/sensors`)} className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold text-white" style={{ background: 'linear-gradient(90deg, rgba(14,165,233,0.2), rgba(14,165,233,0.05))', border: '1px solid rgba(14,165,233,0.25)' }}>
                  <span style={{ color: '#38bdf8' }}>{t('view_sensor_data')}</span>
                  <ArrowRight size={14} style={{ color: '#38bdf8' }} className="rtl-flip" />
                </button>
                <button onClick={() => navigate(`/device/${id}/prediction`)} className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold" style={{ background: 'linear-gradient(90deg, rgba(139,92,246,0.2), rgba(139,92,246,0.05))', border: '1px solid rgba(139,92,246,0.25)' }}>
                  <span style={{ color: '#a78bfa' }}>{t('prediction_title')}</span>
                  <ArrowRight size={14} style={{ color: '#a78bfa' }} className="rtl-flip" />
                </button>
                <button onClick={() => navigate('/reports')} className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-semibold" style={{ background: 'linear-gradient(90deg, rgba(6,182,212,0.2), rgba(6,182,212,0.05))', border: '1px solid rgba(6,182,212,0.25)' }}>
                  <span style={{ color: '#22d3ee' }}>{t('reports_title')}</span>
                  <ArrowRight size={14} style={{ color: '#22d3ee' }} className="rtl-flip" />
                </button>
              </div>
            </div>

            {/* Download PDF */}
            {currentReport && currentReport.pdf_url && (
              <div className="rounded-2xl p-5 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                <h3 className="font-bold mb-3" style={{ color: textPrimary }}>{t('export_analysis')}</h3>
                <button onClick={() => window.open(currentReport.pdf_url, '_blank')} className="w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold text-white" style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
                  <Download size={16} />
                  {t('download_pdf')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
