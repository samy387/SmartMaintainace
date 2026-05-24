import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Thermometer, Activity, Gauge, RefreshCw, ArrowRight, Zap, Trash2, Search } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, ReferenceLine, Legend, ReferenceArea, ComposedChart, Bar, Line } from 'recharts';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import { InlineLoader } from '../components/ProfessionalLoader';

export default function SensorDataScreen() {
  const { t, theme } = useAppContext();
  const { id } = useParams();
  const navigate = useNavigate();
  const [predictions, setPredictions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeMetric, setActiveMetric] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');  // Search for sensor cards

  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';
  const gridStroke = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
  const axisStroke = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
  const tooltipBg = isDark ? '#1e293b' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#e2e8f0';
  const CHART_COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#0ea5e9', '#ec4899', '#f43f5e', '#14b8a6'];

  const getToken = () => getStoredAccessToken();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/get_predictions/${id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPredictions(data.data || []);
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); const iv = setInterval(fetchData, 8000); return () => clearInterval(iv); }, [id]);

  const handleFileDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;
    try {
      const res = await fetch(`${API_BASE}/delete_report/${encodeURIComponent(id || '')}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        navigate('/'); // Go back to dashboard/alerts
      } else {
        const error = await res.json();
        alert('Failed to delete: ' + (error.detail || 'Unknown error'));
      }
    } catch (e) {
      console.error(e);
      alert('Error connecting to the server.');
    }
  };

  const getRadarData = () => {
    if (!predictions || predictions.length === 0) return [];
    const latest = predictions[predictions.length - 1];
    
    // Get all numeric columns dynamically
    const allKeys = Object.keys(latest).filter(k => typeof latest[k] === 'number' && k !== 'timestamp' && k !== 'value' && k !== 'id');
    
    let metricsToUse = allKeys.filter(m => m !== 'health_score' && m !== 'anomaly_score');
    if (metricsToUse.length === 0) {
      metricsToUse = allKeys;
    }
    
    return metricsToUse.map(metric => {
        const maxVal = Math.max(...predictions.map(p => typeof p[metric] === 'number' ? p[metric] : 0));
        const safeMax = (maxVal === 0) ? (metric.includes('score') ? 100 : 1) : maxVal;
        const val = typeof latest[metric] === 'number' ? latest[metric] : 0;
        
        let normalized = 0;
        if (metric === 'health_score' || metric === 'system_health') {
           normalized = 100 - val; 
        } else {
           normalized = Math.min(100, Math.max(0, Math.round((val / safeMax) * 100)));
        }
        
        return {
          subject: metric.replace('_', ' ').toUpperCase(),
          normalized: normalized,
          actual: val
        };
    });
  };

  // Generate dynamic stats and charts from latest reading for ALL columns
  const latest = predictions[predictions.length - 1] || {};
  const numericKeys = Object.keys(latest).filter(k => 
    typeof latest[k] === 'number' && 
    !['id', 'timestamp', 'user_id', 'system_id'].includes(k)
  );

  // Build sensor cards array
  const sensorCards: any[] = [];

  numericKeys.forEach((key, idx) => {
    const value = latest[key];
    const isHealth = key.includes('health');
    const isAnomaly = key.includes('anomaly');
    
    // Choose icon and color based on index or name
    const color = CHART_COLORS[idx % CHART_COLORS.length];
    const icons = {
      health: <Zap size={28} />,
      temp: <Thermometer size={28} />,
      vibra: <Activity size={28} />,
      default: <Gauge size={28} />
    };
    
    let icon = icons.default;
    if (isHealth) icon = icons.health;
    else if (key.includes('temp')) icon = icons.temp;
    else if (key.includes('vibration')) icon = icons.vibra;

    sensorCards.push({
      key: key,
      icon: icon,
      label: key.replace(/_/g, ' ').toUpperCase(),
      value: value,
      unit: isHealth || isAnomaly ? '%' : '',
      color: color,
      gradient: `from-${color} to-slate-400` // Simplified gradient string
    });
  });

  // Fallback if none found
  if (sensorCards.length === 0) {
      sensorCards.push({ key: 'no_data', icon: <Activity size={22}/>, label: 'No Data', value: '—', unit: '', color: '#8b5cf6', gradient: 'from-purple-500 to-violet-500' });
  }

  // Filter sensor cards based on search query (AFTER array is populated)
  const filteredSensorCards = searchQuery 
    ? sensorCards.filter((s: any) => 
        s.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(s.value).includes(searchQuery)
      )
    : sensorCards;

  // Filter predictions for table based on search
  const filteredPredictions = searchQuery
    ? predictions.filter(p => {
        // Check if any field matches search
        return Object.entries(p).some(([key, value]) => {
          if (typeof value === 'number' && String(value).includes(searchQuery)) return true;
          if (typeof value === 'string' && value.toLowerCase().includes(searchQuery.toLowerCase())) return true;
          return key.toLowerCase().includes(searchQuery.toLowerCase());
        });
      })
    : predictions;

  const tableHeaders = ['#', 'Timestamp', ...sensorCards.map(s => s.label)];

  return (
    <div className="min-h-screen p-6 md:p-8 page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/device/${id}`)}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all hover:scale-105"
            style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
          >
            <ArrowLeft size={18} style={{ color: textPrimary }} className="rtl-flip" />
          </button>
          <div>
            <h1 className="text-4xl font-black" style={{ color: textPrimary }}>Sensor Data</h1>
            <p className="text-lg mt-1" style={{ color: textMuted }}>
              Real-time monitoring data — {id?.replace('.csv', '')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search for sensors */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder='Search sensors...'
              className="pl-9 pr-4 py-3 rounded-xl text-base outline-none w-56"
              style={{
                background: cardBg,
                border: `1px solid ${cardBorder}`,
                color: textPrimary,
              }}
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: textMuted }} />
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
            onClick={fetchData}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-base font-semibold hover:bg-purple-500/10 transition-all"
            style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa' }}
          >
            <RefreshCw size={18} />
            Refresh
          </button>
          <button
            onClick={handleFileDelete}
            className="flex items-center gap-2 px-4 py-3 rounded-xl text-base font-semibold hover:bg-red-500/10 transition-all text-red-400"
            style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)' }}
            title="Delete File"
          >
            <Trash2 size={18} />
            Delete
          </button>
          <button
            onClick={() => navigate(`/device/${id}/prediction`)}
            className="flex items-center gap-2 px-6 py-3.5 rounded-xl text-base font-bold text-white transition-all hover:scale-105 hover:shadow-lg"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)', boxShadow: '0 4px 20px rgba(124,58,237,0.3)' }}
          >
            Request Prediction
            <ArrowRight size={18} className="rtl-flip" />
          </button>
        </div>
      </div>

      {loading && predictions.length === 0 ? (
        <div className="flex items-center justify-center h-64">
          <InlineLoader text="Loading..." />
        </div>
      ) : predictions.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 gap-4">
          <Activity size={48} className="opacity-20" style={{ color: textMuted }} />
          <p style={{ color: textMuted }}>No sensor data available</p>
        </div>
      ) : (
        <>
          {/* Premium Sensor Highlights (Smaller/Compact) - Filtered by search */}
          {filteredSensorCards.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-2 mb-6" style={{ background: cardBg, border: `1px dashed ${cardBorder}`, borderRadius: '1rem' }}>
              <Search size={24} style={{ color: textMuted }} className="opacity-50" />
              <p style={{ color: textMuted }}>No sensors match your search</p>
            </div>
          ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
            {filteredSensorCards.map(s => (
              <button
                key={s.key}
                onClick={() => setActiveMetric(s.key)}
                className={`rounded-2xl p-6 transition-all relative overflow-hidden text-left border ${activeMetric === s.key ? 'scale-105 shadow-xl ring-2 ring-purple-500/50' : 'opacity-90 hover:opacity-100'}`}
                style={{ 
                  background: activeMetric === s.key ? 'rgba(139, 92, 246, 0.15)' : cardBg, 
                  borderColor: activeMetric === s.key ? '#8b5cf6' : cardBorder 
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span style={{ color: s.color }} className="opacity-90 scale-125">{s.icon}</span>
                  {activeMetric === s.key && <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />}
                </div>
                <div className="text-3xl font-black truncate mt-2" style={{ color: textPrimary }}>
                  {typeof s.value === 'number' ? s.value.toFixed(1) : s.value}
                  <span className="text-sm lowercase ml-1" style={{ color: textMuted }}>{s.unit}</span>
                </div>
                <div className="text-xs font-bold tracking-wider uppercase mt-2 truncate" style={{ color: textMuted }}>{s.label}</div>
              </button>
            ))}
          </div>
          )}

          {/* Primary Detailed Analysis Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: RPM Gauges (Condensed) */}
            <div className="lg:col-span-4 space-y-4">
               <div className="rounded-2xl p-5 premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                  <h3 className="text-base font-black uppercase tracking-wider mb-4 flex items-center" style={{ color: textMuted }}>
                    <Gauge className="w-5 h-5 mr-2" /> Live Component Gauges
                  </h3>
                  <div className="grid grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1 custom-scrollbar">
                    {getRadarData().map((metricData, idx) => {
                      const getColor = (val: number) => val > 85 ? '#ef4444' : val > 60 ? '#f59e0b' : '#10b981';
                      const color = getColor(metricData.normalized);
                      return (
                        <div key={idx} className="rounded-xl p-3 border flex flex-col items-center justify-center relative bg-black/5" style={{ borderColor: cardBorder }}>
                          <ResponsiveContainer width="100%" height={100}>
                            <PieChart>
                              <Pie
                                data={[{ value: metricData.normalized, fill: color }, { value: 100 - metricData.normalized, fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }]}
                                cx="50%" cy="100%" startAngle={180} endAngle={0} innerRadius={35} outerRadius={45} dataKey="value" stroke="none"
                              />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute flex flex-col items-center bottom-2 w-full text-center">
                            <span className="text-base font-black" style={{ color: textPrimary }}>{metricData.actual.toFixed(1)}</span>
                            <span className="text-xs font-bold uppercase truncate w-full px-1" style={{ color: textMuted }}>{metricData.subject}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
               </div>
            </div>

            {/* Right Column: Active Trend Analysis */}
            <div className="lg:col-span-8">
              {(() => {
                const activeCard = sensorCards.find(c => c.key === (activeMetric || sensorCards[0]?.key));
                if (!activeCard) return null;
                return (
                  <div className="rounded-2xl p-6 premium-card h-full flex flex-col" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
                    <div className="flex items-center justify-between mb-6">
                       <div>
                         <h3 className="text-2xl font-black" style={{ color: textPrimary }}>{activeCard.label} ANALYSIS</h3>
                         <p className="text-sm mt-1" style={{ color: textMuted }}>Showing real-time trend data vs anomaly correlation</p>
                       </div>
                       <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20">
                          <Activity size={16} className="text-purple-400" />
                          <span className="text-xs font-black text-purple-400 uppercase tracking-tighter">Diagnostic View</span>
                       </div>
                    </div>
                    
                    <div className="flex-grow">
                      <ResponsiveContainer width="100%" height={400}>
                        <ComposedChart data={predictions}>
                          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                          <XAxis 
                            dataKey="timestamp" 
                            stroke={axisStroke} 
                            tick={{ fontSize: 12 }} 
                            tickFormatter={(val) => new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          />
                          <YAxis stroke={axisStroke} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(10px)', border: `1px solid ${activeCard.color}40`, borderRadius: 16 }}
                            labelFormatter={(v) => new Date(v).toLocaleString()}
                          />
                          <Legend verticalAlign="top" align="right" />
                          
                          <Bar dataKey="anomaly_score" name="Anomaly Spike" fill="#ef4444" fillOpacity={0.15} barSize={20} radius={[4, 4, 0, 0]} />
                          <Area 
                            type="monotone" 
                            dataKey={activeCard.key} 
                            name={`${activeCard.label} Value`} 
                            stroke={activeCard.color} 
                            strokeWidth={3} 
                            fill={activeCard.color} 
                            fillOpacity={0.1} 
                          />
                          
                          {activeCard.key === 'health_score' && (
                             <>
                               <ReferenceLine y={80} stroke="#10b981" strokeDasharray="3 3" />
                               <ReferenceLine y={60} stroke="#f59e0b" strokeDasharray="3 3" />
                               <ReferenceLine y={40} stroke="#ef4444" strokeDasharray="3 3" />
                             </>
                          )}
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
          {/* Live readings table */}
          <div className="mt-8 rounded-2xl premium-card overflow-hidden" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
            <div className="px-6 py-4 border-b flex items-center gap-3" style={{ borderColor: cardBorder }}>
              <div className="w-10 h-10 rounded-lg bg-indigo-500/10 flex items-center justify-center">
                 <Activity size={20} className="text-indigo-500" />
              </div>
              <h3 className="font-black tracking-wider uppercase text-lg" style={{ color: textPrimary }}>Sensor Readings History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-base">
                <thead>
                  <tr style={{ background: 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${cardBorder}` }}>
                    {tableHeaders.map((h, i) => (
                      <th key={i} className="text-left px-5 py-4 text-sm font-black uppercase tracking-widest whitespace-nowrap" style={{ color: textMuted }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(searchQuery ? filteredPredictions.slice(-10) : predictions.slice(-10)).reverse().map((p, i) => (
                    <tr key={i} className="transition-colors hover:bg-white/5" style={{ borderBottom: `1px solid ${cardBorder}40` }}>
                      <td className="px-5 py-4 text-sm font-bold" style={{ color: textMuted }}>{predictions.length - i}</td>
                      <td className="px-5 py-4 font-mono text-sm whitespace-nowrap" style={{ color: textMuted }}>{new Date(p.timestamp).toLocaleString()}</td>
                      {sensorCards.map(s => (
                        <td key={s.key} className="px-5 py-4 whitespace-nowrap">
                          {s.key === 'health_score' ? (
                            <div className="flex items-center gap-2">
                               <div className="w-1.5 h-1.5 rounded-full" style={{ background: p[s.key] >= 85 ? '#10b981' : p[s.key] >= 70 ? '#f59e0b' : '#ef4444' }} />
                               <span className="font-bold text-base" style={{ color: textPrimary }}>{p[s.key]?.toFixed(1) ?? '—'}{s.unit}</span>
                            </div>
                          ) : (
                            <span className="font-medium text-base" style={{ color: textPrimary }}>{p[s.key]?.toFixed(2) ?? '—'} <span className="text-sm ml-1 opacity-50">{s.unit}</span></span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
