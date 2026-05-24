import { useState } from 'react';
import { UploadCloud, CheckCircle, FileText, ArrowRight, Activity, Zap, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';

export default function UploadData() {
  const { t, theme } = useAppContext();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [reportData, setReportData] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const isDark = theme === 'dark';
  const textPrimary = isDark ? '#f8fafc' : '#0f172a';
  const textSecondary = isDark ? '#94a3b8' : '#334155';
  const cardBg = isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)';
  const dropZoneBg = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)';

  const handleUpload = async (file: File) => {
    setLoading(true);
    setSuccess(false);
    const token = getStoredAccessToken();
    const formData = new FormData();
    formData.append('file', file);
    
    try {
      const res = await fetch(`${API_BASE}/process_data`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if(res.ok) {
        setReportData(data);
        setSuccess(true);
      } else {
        alert("Error: " + (data.detail || data.message));
      }
    } catch(e: any) {
        alert("Upload error: " + e.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 page-enter">
        <div 
          className="premium-card w-full max-w-2xl p-8 md:p-12 relative overflow-hidden" 
          style={{ background: cardBg, borderRadius: '32px' }}
        >
            {/* Aesthetic Glows */}
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-purple-500/10 blur-[100px] pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full bg-blue-500/10 blur-[100px] pointer-events-none" />
            
            <div className="relative z-10 text-center">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 mb-6">
                    <Zap size={14} className="text-purple-400" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-400">AI Data Processor</span>
                </div>
                
                <h1 className="text-4xl font-black mb-4 tracking-tight" style={{ color: textPrimary }}>
                    Ingest Machine Telemetry
                </h1>
                <p className="max-w-md mx-auto mb-6 text-sm leading-relaxed" style={{ color: textSecondary }}>
                    Feed your machine sensor CSV logs into our SentinelAI model to generate predictive maintenance reports, health scoring, and RUL estimations.
                </p>
                
                {/* Search bar for uploaded files */}
                <div className="relative max-w-md mx-auto mb-8">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search uploaded files, system IDs..."
                    className="pl-9 pr-8 py-2.5 rounded-xl text-sm outline-none w-full"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
                      border: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                      color: textPrimary,
                    }}
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: textSecondary }} />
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
                
                {searchQuery && (
                  <div className="mb-6 p-3 rounded-xl text-center" style={{ background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)' }}>
                    <p className="text-sm" style={{ color: textSecondary }}>
                      Searching for: <span className="font-bold" style={{ color: textPrimary }}>{searchQuery}</span>
                    </p>
                  </div>
                )}

                {!success ? (
                    <div 
                        className={`group relative border-2 border-dashed rounded-[24px] p-12 transition-all duration-500 ${loading ? 'border-purple-500' : 'border-slate-700/50 hover:border-purple-500/50'}`}
                        style={{ background: dropZoneBg }}
                    >
                        <input 
                           type="file" 
                           accept=".csv" 
                           onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
                           className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                           disabled={loading}
                        />
                        
                        <div className="flex flex-col items-center gap-4 relative z-10">
                            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center transition-all duration-500 ${loading ? 'bg-purple-500 shadow-[0_0_30px_rgba(168,85,247,0.5)]' : 'bg-slate-500/10 group-hover:bg-purple-500/20'}`}>
                                <UploadCloud className={`w-10 h-10 ${loading ? 'text-white animate-bounce' : 'text-slate-400 group-hover:text-purple-400'}`} />
                            </div>
                            
                            {loading ? (
                                <div className="space-y-3">
                                    <span className="block text-lg font-black text-purple-400 animate-pulse uppercase tracking-widest">Architecting Neural Pathways...</span>
                                    <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-auto">
                                        <div className="h-full bg-gradient-to-r from-purple-500 to-pink-500 animate-[ticker_2s_linear_infinite]" style={{ width: '50%' }} />
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className="space-y-1">
                                        <span className="block text-lg font-bold" style={{ color: textPrimary }}>Click or Drag CSV Logs</span>
                                        <span className="block text-[11px] font-medium tracking-wide" style={{ color: textSecondary }}>Supporting all industrial telemetry formats</span>
                                    </div>
                                    <div className="mt-4 flex items-center gap-4 justify-center">
                                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/20 border border-white/5 shadow-inner">
                                            <FileText size={12} className="text-slate-500" />
                                            <span className="text-[10px] font-bold text-slate-500 uppercase">.CSV ONLY</span>
                                        </div>
                                        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/20 border border-white/5 shadow-inner">
                                            <Activity size={12} className="text-slate-500" />
                                            <span className="text-[10px] font-bold text-slate-500 uppercase">MAX 50MB</span>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-8 animate-fade-in relative z-10">
                        <div className="w-24 h-24 bg-emerald-500/20 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(16,185,129,0.2)]">
                            <CheckCircle className="w-12 h-12 text-emerald-400 animate-[scale_0.5s_ease-out]" />
                        </div>
                        
                        <div>
                            <h2 className="text-3xl font-black mb-2" style={{ color: '#10b981' }}>Analysis Matrix Ready!</h2>
                            <p className="text-sm font-medium opacity-80" style={{ color: textSecondary }}>
                                Model successfully mapped and processed <b>{reportData?.system_id}</b>
                            </p>
                            {searchQuery && (
                              <p className="text-xs mt-2" style={{ color: '#a78bfa' }}>
                                Matched search: "{searchQuery}"
                              </p>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto">
                             <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                                 <span className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Health Status</span>
                                 <span className="text-sm font-black text-emerald-400 uppercase">{reportData?.health_status || 'Analyzed'}</span>
                             </div>
                             <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                                 <span className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Data Points</span>
                                 <span className="text-sm font-black text-white">{reportData?.summary?.match(/\d+/)?.[0] || '10k+'}</span>
                             </div>
                        </div>

                        <div className="flex flex-col gap-3">
                            <button 
                               onClick={() => navigate(`/device/${reportData?.system_id}`)}
                               className="glow-btn bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-[1.02] text-white px-8 py-4 rounded-2xl font-black transition-all shadow-xl flex items-center justify-center gap-3"
                            >
                                Enter Monitoring Suite
                                <ArrowRight size={20} />
                            </button>
                            <button 
                                onClick={() => setSuccess(false)} 
                                className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 hover:text-white transition-colors"
                            >
                                Process Another Dataset
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
}
