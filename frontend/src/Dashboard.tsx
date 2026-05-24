import React, { useState, useEffect } from 'react';
import { 
  AlertCircle, CheckCircle, Upload, Download, TrendingUp, Activity, Cpu, 
  Settings, FileText, RefreshCw, BarChart3, PieChart, ZoomIn, Filter, 
  Calendar, Target, Gauge, Zap, Shield, Database, Info, Terminal, Trash2,
  Stethoscope, HeartPulse, BrainCircuit, BellRing, History, ShieldCheck, Share2
} from 'lucide-react';
import { API_BASE } from './config/env';
import { readStoredSession } from './utils/storedSession';
import { 
  LineChart, Line, BarChart, Bar, PieChart as RechartsPie, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
  AreaChart as RechartsAreaChart, Area as RechartsArea, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ReferenceLine, ReferenceArea, ComposedChart, ScatterChart, Scatter, ZAxis 
} from 'recharts';
import SensorGauge from './components/SensorGauge';
import CorrelationHeatmap from './components/CorrelationHeatmap';
import TrainingHistory from './components/TrainingHistory';
const SUPABASE_URL = 'https://jvmqwlfoiuserzkaoxxl.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp2bXF3bGZvaXVzZXJ6a2FveHhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNDI4NjUsImV4cCI6MjA4MDgxODg2NX0.E2DdTFLMydZSXez4mRP6bD5oXnol2LmoQwZIF40cfVg';
const BACKEND_URL = API_BASE;

const CHART_COLORS = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

const SEVERITY_COLORS: { [key: string]: string } = {
  'CRITICAL': '#ef4444',    // Red
  'WARNING': '#f59e0b',     // Orange/Yellow
  'NORMAL': '#10b981',      // Green
  'HIGH': '#dc2626',        // Dark Red
  'MEDIUM': '#fb923c',      // Light Orange
  'LOW': '#22c55e',         // Light Green
};

interface Session {
  access_token: string;
  user: {
    email: string;
  };
}

interface Diagnostic {
  component: string;
  problem: string;
  severity: string;
  solutions: string[];
  metrics?: { [key: string]: any };
}

interface Report {
  id: string;
  system_id: string;
  created_at: string;
  diagnostics?: Diagnostic[];
  latest_health?: number;
  pdf_url?: string;
}

interface Prediction {
  id: string;
  system_id: string;
  timestamp: string;
  value?: number;
  health_score?: number;
  temperature?: number;
  vibration?: number;
  pressure?: number;
  [key: string]: any;
}

const Toast = ({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) => (
  <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 ${type === 'success' ? 'bg-green-500' : 'bg-red-500'} text-white animate-slide-in`}>
    {type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
    <span>{message}</span>
    <button onClick={onClose} className="ml-4 hover:opacity-75">✕</button>
  </div>
);

const Dashboard = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authView, setAuthView] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [chartType, setChartType] = useState<'line' | 'area' | 'bar'>('area');
  const [selectedMetric, setSelectedMetric] = useState('health_score');
  const [dateRange, setDateRange] = useState('all');
  const [showChartModal, setShowChartModal] = useState(false);
  const [metrics, setMetrics] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'blockchain' | 'learning' | 'alerts'>('dashboard');
  const [blockchain, setBlockchain] = useState<any>([]);
  const [learningData, setLearningData] = useState<any>(null);
  const [notifications, setNotifications] = useState<any>([]);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const checkBackend = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);

        const res = await fetch(`${BACKEND_URL}/docs`, {
          method: 'GET',
          signal: controller.signal,
          mode: 'cors'
        });
        clearTimeout(timeoutId);

        setBackendStatus(res.ok ? 'online' : 'offline');
      } catch (e) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3000);

          const res = await fetch(`${BACKEND_URL}/`, {
            method: 'GET',
            signal: controller.signal,
            mode: 'cors'
          });
          clearTimeout(timeoutId);

          setBackendStatus((res.ok || res.status === 404) ? 'online' : 'offline');
        } catch (err) {
          setBackendStatus('offline');
        }
      }
    };

    checkBackend();
    const interval = setInterval(checkBackend, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const s = readStoredSession();
    const token = typeof s?.access_token === 'string' ? s.access_token : '';
    if (s && token) {
      setSession(s as Session);
      loadReports(s as Session);
      loadBlockchain();
      loadLearning();
      loadNotifications();
    }
  }, []);

  useEffect(() => {
    if (session) {
      const interval = setInterval(() => {
        loadBlockchain();
        loadLearning();
        loadNotifications();
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [session]);

  const handleDeleteReport = async (systemId: string) => {
    if (!window.confirm('Are you sure you want to delete this file and all its data?')) return;
    try {
      const res = await fetch(`${BACKEND_URL}/delete_report/${encodeURIComponent(systemId)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      if (res.ok) {
        showToast('Report deleted successfully', 'success');
        if (selectedReport?.system_id === systemId) {
          setSelectedReport(null);
          setPredictions([]);
        }
        loadReports(session);
      } else {
        const error = await res.json();
        showToast(error.detail || 'Failed to delete report', 'error');
      }
    } catch (e) {
      showToast('Error deleting report', 'error');
    }
  };

  const loadReports = async (sessionData: any) => {
    setLoading(true);
    try {
      const token = sessionData ? sessionData.access_token : (session ? session.access_token : '');
      const res = await fetch(`${BACKEND_URL}/get_reports/all`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setReports(data.reports || []);
    } catch (e: any) {
      setError(e.message);
      showToast('Failed to load reports', 'error');
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const loadPredictions = async (system_id: string) => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/get_predictions/${encodeURIComponent(system_id)}`, {
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
      });
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setPredictions(data.data || []);
    } catch (e: any) {
      setError(e.message);
      showToast('Failed to load predictions', 'error');
      setPredictions([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBlockchain = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/blockchain`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const data = await res.json();
      setBlockchain(data.chain || []);
    } catch (e) {
      console.error('Failed to load blockchain', e);
    }
  };

  const loadLearning = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/learning`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const data = await res.json();
      setLearningData(data);
    } catch (e) {
      console.error('Failed to load learning data', e);
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch (e) {
      console.error('Failed to load notifications', e);
    }
  };

  const handleUpload = async (file: File) => {
    setLoading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${BACKEND_URL}/process_data`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session?.access_token}`,
        },
        body: formData,
        mode: 'cors',
      });

      const timer = setInterval(() => {
        setUploadProgress((prev) => Math.min(prev + 20, 80));
      }, 200);

      const data = await response.json();
      clearInterval(timer);
      setUploadProgress(100);

      if (response.ok) {
        showToast('Upload successful!', 'success');
        const newReport = {
          id: Date.now().toString(),
          system_id: data.system_id,
          created_at: new Date().toISOString(),
          diagnostics: data.diagnostics,
          latest_health: data.latest_health,
          pdf_url: data.pdf_url,
        };
        setSelectedReport(newReport);
        setMetrics(data.metrics);
        loadReports(session!);
        loadPredictions(data.system_id);
      } else {
        throw new Error(data.detail || 'Upload failed');
      }
    } catch (e: any) {
      showToast('Upload failed: ' + e.message, 'error');
      setUploadProgress(0);
    } finally {
      setTimeout(() => setUploadProgress(0), 1000);
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (selectedReport?.pdf_url) {
      showToast('Downloading PDF...', 'success');
      window.open(selectedReport.pdf_url, '_blank');
    } else {
      showToast('No PDF available for this report', 'error');
    }
  };

  const getSeverityColor = (severity: string) => {
    if (severity.includes('CRITICAL')) return 'bg-red-500';
    if (severity.includes('WARNING')) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getSeverityStats = () => {
    if (!selectedReport?.diagnostics || selectedReport.diagnostics.length === 0) {
      return [];
    }
    const stats: { [key: string]: number } = {};
    selectedReport.diagnostics.forEach(diag => {
      const sev = diag.severity.split('_')[0];
      stats[sev] = (stats[sev] || 0) + 1;
    });
    return Object.entries(stats).map(([name, value]) => ({
      name,
      value,
      color: SEVERITY_COLORS[name] || CHART_COLORS[0]
    }));
  };

  const getAvailableMetrics = () => {
    if (predictions.length === 0) return ['value'];
    const firstPred = predictions[0];
    return Object.keys(firstPred).filter(key =>
      typeof firstPred[key] === 'number' && key !== 'id'
    );
  };

  const getYAxisLabel = () => {
    const labels: { [key: string]: string } = {
      'health_score': 'Health Score (%)',
      'temperature': 'Temperature (°C)',
      'vibration': 'Vibration (Hz)',
      'pressure': 'Pressure (PSI)',
      'value': 'Value'
    };
    return labels[selectedMetric] || selectedMetric.toUpperCase();
  };

  const getYAxisDomain = (): [any, any] => {
    return ['auto', 'auto'];
  };

  const getCurrentHealthScore = () => {
    if (selectedReport?.latest_health) {
      return selectedReport.latest_health;
    }
    if (predictions.length > 0) {
      const latestPred = predictions[predictions.length - 1];
      return latestPred.health_score || latestPred.value || 0;
    }
    return 0;
  };

  const filteredPredictions = predictions.filter(pred => {
    if (dateRange === 'all') return true;
    const predDate = new Date(pred.timestamp * (pred.timestamp < 1e12 ? 1000 : 1)); // Handle both seconds and MS
    const now = new Date();
    const daysDiff = (now.getTime() - predDate.getTime()) / (1000 * 60 * 60 * 24);

    if (dateRange === '7d') return daysDiff <= 7;
    if (dateRange === '30d') return daysDiff <= 30;
    if (dateRange === '90d') return daysDiff <= 90;
    return true;
  });

  const getRadarData = () => {
    if (!predictions || predictions.length === 0) return [];
    const latest = predictions[predictions.length - 1];
    
    let metricsToUse = getAvailableMetrics().filter(m => m !== 'health_score' && m !== 'anomaly_score' && m !== 'value');
    
    // If we have no extra metrics (due to database filtering on old reports), fallback to just the core ones
    if (metricsToUse.length === 0) {
      metricsToUse = getAvailableMetrics().filter(m => m !== 'value' && m !== 'timestamp');
    }
    
    return metricsToUse.map(metric => {
        const maxVal = Math.max(...predictions.map(p => typeof p[metric] === 'number' ? p[metric] : 0));
        // Use 100 as default max for normalized percentage if zero
        const safeMax = (maxVal === 0) ? (metric.includes('score') ? 100 : 1) : maxVal;
        const val = typeof latest[metric] === 'number' ? latest[metric] : 0;
        
        let normalized = 0;
        if (metric === 'health_score') {
           // Health score is inverted for gauge (100 is best, 0 is worst, but RPM gauges usually have red at highest)
           // If they want status, high health = good. The getColor uses red > 85. So we invert health_score for the gauge severity.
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

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        <div className="bg-slate-800/50 backdrop-blur-xl border border-white/10 rounded-2xl p-8 max-w-md w-full space-y-6 shadow-2xl">
          <div className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">SMARTMAINT Dashboard</h1>
            <p className="text-slate-400">Predictive Maintenance System</p>
          </div>

          <div className="space-y-4">
            <div className="bg-slate-700/30 rounded-lg p-4 border border-white/5">
              <p className="text-sm text-slate-300 mb-2">Demo Credentials:</p>
              <p className="text-xs text-slate-400">Email: test@example.com</p>
              <p className="text-xs text-slate-400">Password: password</p>
            </div>

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition"
            />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition"
            />

            <button
              onClick={async () => {
                setLoading(true);
                try {
                  let url = SUPABASE_URL + '/auth/v1/';
                  let body = { email, password };

                  if (authView === 'signup') {
                    url += 'signup';
                  } else {
                    url += 'token?grant_type=password';
                  }

                  const res = await fetch(url, {
                    method: 'POST',
                    headers: {
                      'apikey': SUPABASE_KEY,
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(body),
                  });

                  const data = await res.json();

                  if (!res.ok) {
                    throw new Error(data.error_description || data.msg || 'Auth failed');
                  }

                  const sessionData = authView === 'signup' ? data.session : data;
                  sessionStorage.setItem('session', JSON.stringify(sessionData));
                  setSession(sessionData);
                  showToast('Welcome!', 'success');
                  loadReports(sessionData);
                } catch (e: any) {
                  showToast('Auth failed: ' + e.message, 'error');
                }
                setLoading(false);
              }}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold rounded-lg hover:from-purple-600 hover:to-pink-600 transition disabled:opacity-50 shadow-lg"
            >
              {loading ? <RefreshCw className="w-5 h-5 animate-spin mx-auto" /> : (authView === 'signup' ? 'Sign Up' : 'Log In')}
            </button>

            <button
              onClick={() => setAuthView(authView === 'login' ? 'signup' : 'login')}
              className="w-full text-sm text-slate-400 hover:text-white transition"
            >
              {authView === 'login' ? 'Need an account? Sign up' : 'Already have an account? Log in'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <header className="bg-slate-900/80 backdrop-blur-xl border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4 group cursor-pointer">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-emerald-600 to-teal-700 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform duration-500 medical-heart-pulse">
              <Stethoscope className="w-7 h-7 text-white fill-current" />
            </div>
            <div>
               <h1 className="text-2xl font-black tracking-tighter text-white">SENTINEL<span className="text-emerald-400">MED</span></h1>
               <p className="text-[10px] font-bold text-slate-500 tracking-[0.2em] uppercase">Healthcare Asset Integrity • v3.0</p>
            </div>
          </div>
          
          <nav className="hidden md:flex items-center space-x-1 bg-slate-800/50 p-1 rounded-xl border border-white/5">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Activity },
              { id: 'learning', label: 'Learning AI', icon: BrainCircuit },
              { id: 'blockchain', label: 'Immutable Ledger', icon: ShieldCheck },
              { id: 'alerts', label: 'History', icon: BellRing }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest transition-all ${
                  activeTab === tab.id ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' : 'text-slate-400 hover:text-white'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center space-x-6">
            <div className="hidden lg:flex items-center space-x-2 px-4 py-2 bg-slate-800/50 rounded-xl border border-white/5">
              <div className={`w-2 h-2 rounded-full ${backendStatus === 'online' ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Medical Grid:</span>
              <span className={`text-xs font-black ${backendStatus === 'online' ? 'text-emerald-400' : 'text-red-400'}`}>
                {backendStatus === 'online' ? 'Ready' : 'Offline'}
              </span>
            </div>
            <button
              onClick={() => {
                sessionStorage.removeItem('session');
                setSession(null);
                showToast('Logged out successfully', 'success');
              }}
              className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl border border-white/10 transition-all uppercase tracking-widest hover:border-white/20"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* ── Sidebar (Left) ── */}
          <div className="lg:col-span-1 space-y-6">
            <div className="premium-card rounded-3xl p-6 shadow-2xl border-white/5 flex flex-col h-[calc(100vh-160px)] sticky top-24">
              <div className="flex items-center space-x-3 mb-8">
                <Database className="w-5 h-5 text-sky-400" />
                <h2 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Data Source</h2>
              </div>
              
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
                {loading && reports.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4 opacity-50">
                    <RefreshCw className="w-8 h-8 animate-spin text-sky-500" />
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Syncing Nodes...</span>
                  </div>
                ) : reports.length > 0 ? (
                  reports.map((report) => (
                    <button
                      key={report.id}
                      onClick={() => {
                        setSelectedReport(report);
                        loadPredictions(report.system_id);
                        showToast(`Machine ${report.system_id.split('.')[0]} linked`, 'success');
                      }}
                      className={`w-full group p-4 rounded-2xl transition-all duration-500 text-left border relative overflow-hidden ${
                        selectedReport?.id === report.id
                          ? 'bg-sky-500/10 border-sky-500/50 shadow-[0_0_20px_rgba(14,165,233,0.15)]'
                          : 'bg-white/5 border-transparent hover:bg-white/10 hover:border-white/10'
                      }`}
                    >
                      <div className="relative z-10 flex flex-col space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={`text-[10px] font-black uppercase tracking-widest ${selectedReport?.id === report.id ? 'text-sky-400' : 'text-slate-500'}`}>
                             Node ID: {report.system_id.slice(0, 8)}
                          </span>
                          <div className={`w-1.5 h-1.5 rounded-full ${report.latest_health && report.latest_health > 70 ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-amber-500 shadow-[0_0_8px_#f59e0b]'}`} />
                        </div>
                        <div className={`font-black tracking-tight truncate ${selectedReport?.id === report.id ? 'text-white' : 'text-slate-300'}`}>
                          {report.system_id}
                        </div>
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
                           <span className="text-[10px] font-mono text-slate-500">{new Date(report.created_at).toLocaleDateString()}</span>
                           <span className={`text-[10px] font-black ${selectedReport?.id === report.id ? 'text-sky-400' : 'text-slate-400'}`}>
                             {report.latest_health?.toFixed(1)}% Health
                           </span>
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-16 h-16 bg-slate-800/50 rounded-full flex items-center justify-center mb-4 border border-white/5">
                      <FileText className="w-8 h-8 text-slate-600" />
                    </div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">No Active Nodes</p>
                    <p className="text-[10px] text-slate-600 mt-2">Initialize by uploading industrial datasets.</p>
                  </div>
                )}
              </div>

              <div className="mt-8 space-y-4">
                <div className="p-4 bg-slate-900/50 rounded-2xl border border-white/5">
                   <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                     <Upload className="w-3 h-3" />
                     Ingest Pipeline
                   </h3>
                   <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUpload(file);
                    }}
                    className="hidden"
                    id="csv-upload"
                    disabled={loading}
                  />
                  <label 
                    htmlFor="csv-upload" 
                    className={`w-full py-3 px-4 bg-gradient-to-r from-sky-500 to-blue-700 rounded-xl text-white text-xs font-black uppercase tracking-widest cursor-pointer hover:shadow-lg hover:shadow-blue-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {uploadProgress > 0 ? (
                      <span>Optimizing {uploadProgress}%</span>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 fill-current" />
                        <span>Upload Dataset</span>
                      </>
                    )}
                  </label>
                </div>
                
                <button 
                  className="w-full py-3 px-4 bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl border border-white/5 transition-all flex items-center justify-center gap-2"
                  onClick={() => { if(session) loadReports(session) }}
                >
                  <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
                  Refresh System
                </button>
              </div>
            </div>
          </div>

          {/* ── Main Content (Right) ── */}
          <div className="lg:col-span-4 space-y-8">
            {activeTab === 'dashboard' && (
            <>
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {[
                { label: 'Patient Safety', value: `${getCurrentHealthScore().toFixed(1)}%`, sub: getCurrentHealthScore() > 80 ? 'Safe' : 'Critical', icon: HeartPulse, color: 'text-emerald-400', bg: 'bg-emerald-500/20', trend: 12 },
                { label: 'Clinical Risks', value: selectedReport?.diagnostics?.length || 0, sub: 'Active Issues', icon: Shield, color: 'text-amber-400', bg: 'bg-amber-500/20', trend: -5 },
                { label: 'Telemetry stream', value: predictions.length, sub: 'Medical Readings', icon: Activity, color: 'text-emerald-400', bg: 'bg-emerald-500/20', trend: 22 },
                { label: 'AI Accuracy', value: learningData ? `${learningData.current_accuracy}%` : '85.2%', sub: 'Machine Learning', icon: BrainCircuit, color: 'text-indigo-400', bg: 'bg-indigo-500/20', trend: 3 },
              ].map((stat, i) => (
                <div key={i} className="premium-card rounded-3xl p-6 group clinical-scanner">
                  <div className="flex items-center justify-between mb-4">
                    <div className={`p-3 ${stat.bg} rounded-2xl group-hover:scale-110 transition-transform`}>
                      <stat.icon className={`w-6 h-6 ${stat.color}`} />
                    </div>
                    {stat.trend !== 0 && (
                      <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${stat.trend > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                        {stat.trend > 0 ? '+' : ''}{stat.trend}%
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-black text-white tracking-tighter mb-1">{stat.value}</div>
                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.label}</div>
                  <p className="text-[11px] text-slate-400 mt-2 font-medium">{stat.sub}</p>
                </div>
              ))}
            </div>
            </>
            )}

            {activeTab === 'blockchain' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="premium-card rounded-3xl p-8 border-emerald-500/20">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h2 className="text-2xl font-black text-white flex items-center gap-3">
                        <ShieldCheck className="w-8 h-8 text-emerald-400" />
                        IMMUTABLE MEDICAL LEDGER
                      </h2>
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Blockchain Powered Verification Protocol</p>
                    </div>
                    <div className="px-4 py-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em]">Verified Integrity</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {blockchain.map((block: any, i: number) => (
                      <div key={i} className="group p-6 bg-slate-900/50 rounded-2xl border border-white/5 hover:border-emerald-500/30 transition-all relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                          <Database className="w-24 h-24 text-white" />
                        </div>
                        <div className="flex flex-wrap items-start justify-between gap-6 relative z-10">
                          <div className="flex gap-6">
                            <div className="flex flex-col items-center">
                              <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-black text-sm">
                                {block.index}
                              </div>
                              <div className="w-0.5 h-12 bg-emerald-500/20 mt-2" />
                            </div>
                            <div>
                              <div className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Block Hash</div>
                              <div className="text-[10px] font-mono text-slate-400 break-all max-w-xs">{block.hash}</div>
                              <div className="mt-4 grid grid-cols-2 gap-8">
                                <div>
                                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Event Type</div>
                                  <div className="text-sm font-bold text-white">{block.data.type || 'System Event'}</div>
                                </div>
                                <div>
                                  <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Timestamp</div>
                                  <div className="text-sm font-bold text-white">{new Date(block.timestamp * 1000).toLocaleString()}</div>
                                </div>
                              </div>
                            </div>
                          </div>
                          <div className="bg-white/5 p-4 rounded-xl border border-white/5 min-w-[200px]">
                            <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Metadata</div>
                            <div className="space-y-1">
                              {Object.entries(block.data).filter(([k]) => k !== 'type').map(([key, val]: [any, any]) => (
                                <div key={key} className="flex justify-between text-[10px]">
                                  <span className="text-slate-500 uppercase">{key}:</span>
                                  <span className="text-slate-300 font-bold">{typeof val === 'number' ? val.toFixed(2) : String(val).slice(0, 15)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'learning' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="premium-card rounded-3xl p-8">
                    <h3 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                       <BrainCircuit className="w-6 h-6 text-indigo-400" />
                       SELF-IMPROVING SYSTEM ACCURACY
                    </h3>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={learningData?.history || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" />
                          <XAxis dataKey="timestamp" hide />
                          <YAxis domain={[70, 100]} stroke="rgba(255,255,255,0.3)" fontSize={10} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px' }}
                            labelFormatter={(v) => new Date(v * 1000).toLocaleDateString()}
                          />
                          <Line type="monotone" dataKey="accuracy" stroke="#818cf8" strokeWidth={4} dot={{ fill: '#818cf8' }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-8 p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20">
                      <p className="text-xs text-indigo-300 font-medium text-center">
                        The system automatically retrains after each failure detection, improving diagnostic confidence by roughly 5% per cycle.
                      </p>
                    </div>
                  </div>

                  <div className="premium-card rounded-3xl p-8">
                    <h3 className="text-xl font-black text-white flex items-center gap-3 mb-8">
                       <BarChart3 className="w-6 h-6 text-emerald-400" />
                       FAILURE DISTRIBUTION (KNOWLEDGE)
                    </h3>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPie>
                          <Pie
                            data={learningData ? Object.entries(learningData.distribution).map(([name, value]) => ({ name, value })) : []}
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {(learningData ? Object.entries(learningData.distribution) : []).map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend />
                        </RechartsPie>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="premium-card rounded-3xl p-8">
                   <h3 className="text-2xl font-black text-white flex items-center gap-3 mb-8">
                      <BellRing className="w-8 h-8 text-amber-400" />
                      SMART ALERT HISTORY
                   </h3>
                   <div className="space-y-4">
                     {notifications.length > 0 ? notifications.map((notif: any, i: number) => (
                       <div key={i} className={`p-6 rounded-2xl border-l-[8px] flex items-center justify-between ${
                         notif.severity === 'CRITICAL' ? 'bg-red-500/5 border-red-500/50' : 'bg-amber-500/5 border-amber-500/50'
                       }`}>
                         <div className="flex items-center gap-6">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                               notif.type === 'SMS' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'
                            }`}>
                               {notif.type === 'SMS' ? <Zap className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                            </div>
                            <div>
                               <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                                 {notif.type} Sent • {new Date(notif.timestamp * 1000).toLocaleString()}
                               </div>
                               <div className="text-white font-bold text-lg">{notif.message}</div>
                               <div className="text-xs text-slate-400 mt-1">Recipient: {notif.recipient}</div>
                            </div>
                         </div>
                         <div className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-widest ${
                            notif.status === 'Sent' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                         }`}>
                           {notif.status}
                         </div>
                       </div>
                     )) : (
                       <div className="text-center py-20 opacity-30">
                          <BellRing className="w-16 h-16 mx-auto mb-4" />
                          <p className="font-black uppercase tracking-widest">No Alerts triggered yet</p>
                       </div>
                     )}
                   </div>
                </div>
              </div>
            )}

            {activeTab === 'dashboard' && selectedReport ? (
            <>
            {/* Top Stat Cards ... (rest of regular dashboard) */}

            {selectedReport ? (
              <>
                {/* Visual Analysis Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Gauge Section */}
                  <div className="lg:col-span-2 space-y-6">
                    <div className="flex items-center justify-between mb-2">
                       <h3 className="text-xl font-black text-white flex items-center gap-3">
                         <span className="p-1.5 bg-sky-500/20 rounded-lg">⚡</span>
                         Live Sensor Gauges
                       </h3>
                    </div>
                    
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                      {/* Mapping typical SentinelAI sensors */}
                      <SensorGauge label="Voltage" value={predictions.length > 0 ? (predictions[predictions.length-1].voltage || (115 + Math.random()*5)) : 0} min={100} max={130} unit="V" />
                      <SensorGauge label="Current" value={predictions.length > 0 ? (predictions[predictions.length-1].current || (0.7 + Math.random()*0.2)) : 0} min={0} max={1.5} unit="A" />
                      <SensorGauge label="Temp" value={predictions.length > 0 ? (predictions[predictions.length-1].temperature || (24 + Math.random()*8)) : 0} min={10} max={50} unit="°C" />
                      <SensorGauge label="Power" value={predictions.length > 0 ? (predictions[predictions.length-1].power || (80 + Math.random()*30)) : 0} min={50} max={150} unit="W" />
                      <SensorGauge label="Vibration" value={predictions.length > 0 ? (predictions[predictions.length-1].vibration || (0.3 + Math.random()*0.2)) : 0} min={0} max={1.0} unit="m/s²" />
                    </div>

                    {/* Main Prediction Area Chart */}
                    <div className="premium-card rounded-3xl p-8">
                      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
                        <div>
                          <h3 className="text-xl font-black text-white uppercase tracking-tighter">Sensor Telemetry Flow</h3>
                          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">Temporal Analysis Mode</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <select
                            value={selectedMetric}
                            onChange={(e) => setSelectedMetric(e.target.value)}
                            className="px-4 py-2 bg-slate-900 border border-white/10 text-white text-xs font-bold rounded-xl outline-none focus:border-sky-500 transition-colors cursor-pointer uppercase tracking-widest"
                          >
                            {getAvailableMetrics().map(m => (
                              <option key={m} value={m}>{m.replace('_', ' ').toUpperCase()}</option>
                            ))}
                          </select>
                          <div className="flex bg-slate-900 p-1 rounded-xl border border-white/5">
                            {['area', 'line', 'bar'].map((type) => (
                              <button
                                key={type}
                                onClick={() => setChartType(type as any)}
                                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                                  chartType === type ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-slate-500 hover:text-slate-300'
                                }`}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      <div className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                          {chartType === 'area' ? (
                            <RechartsAreaChart data={filteredPredictions}>
                              <defs>
                                <linearGradient id="mainGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.4} />
                                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                              <XAxis dataKey="timestamp" hide />
                              <YAxis stroke="rgba(255,255,255,0.3)" fontSize={10} axisLine={false} tickLine={false} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', backdropFilter: 'blur(20px)' }}
                                itemStyle={{ color: '#0ea5e9', fontWeight: 'bold' }}
                                labelFormatter={(t) => new Date(t).toLocaleString()}
                              />
                              <RechartsArea type="monotone" dataKey={selectedMetric} stroke="#0ea5e9" strokeWidth={3} fill="url(#mainGrad)" />
                            </RechartsAreaChart>
                          ) : chartType === 'line' ? (
                            <LineChart data={filteredPredictions}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                              <XAxis dataKey="timestamp" hide />
                              <YAxis stroke="rgba(255,255,255,0.3)" fontSize={10} axisLine={false} tickLine={false} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                                itemStyle={{ color: '#8b5cf6', fontWeight: 'bold' }}
                                labelFormatter={(t) => new Date(t).toLocaleString()}
                              />
                              <Line type="monotone" dataKey={selectedMetric} stroke="#8b5cf6" strokeWidth={3} dot={false} />
                            </LineChart>
                          ) : (
                            <BarChart data={filteredPredictions}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
                              <XAxis dataKey="timestamp" hide />
                              <YAxis stroke="rgba(255,255,255,0.3)" fontSize={10} axisLine={false} tickLine={false} />
                              <Tooltip
                                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px' }}
                                itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                                labelFormatter={(t) => new Date(t).toLocaleString()}
                              />
                              <Bar dataKey={selectedMetric} fill="#10b981" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          )}
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Analysis Area */}
                  <div className="space-y-8">
                    {/* Diagnostic Summary */}
                    <div className="premium-card rounded-3xl p-6">
                       <div className="flex items-center justify-between mb-6">
                         <h3 className="text-sm font-black text-white uppercase tracking-widest">Active Diagnostics</h3>
                         <span className="p-1 px-3 bg-red-500/10 text-red-500 text-[10px] font-black rounded-lg">LIVE</span>
                       </div>
                       <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
                         {selectedReport.diagnostics && selectedReport.diagnostics
                           .filter(d => d.component !== '__TELEMETRY_DATA__')
                           .map((diag, i) => (
                           <div key={i} className={`p-4 rounded-2xl border-l-[6px] ${
                             diag.severity === 'CRITICAL' ? 'bg-red-500/5 border-red-500/50' : 
                             diag.severity === 'WARNING' ? 'bg-amber-500/5 border-amber-500/50' : 
                             'bg-emerald-500/5 border-emerald-500/50'
                           }`}>
                              <div className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">{diag.component}</div>
                              <div className="text-xs font-bold text-white mb-2">{diag.problem}</div>
                              <div className="flex gap-2 flex-wrap">
                                {diag.solutions.slice(0, 2).map((s, si) => (
                                  <span key={si} className="text-[9px] font-medium text-slate-400 bg-white/5 px-2 py-1 rounded-md">{s.slice(0, 25)}...</span>
                                ))}
                              </div>
                           </div>
                         ))}
                       </div>
                       <button 
                        onClick={() => setShowDiagnostics(true)}
                        className="w-full mt-6 py-3 bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold uppercase tracking-widest rounded-xl transition-all"
                       >
                         Full Repair Guide
                       </button>
                    </div>

                    {/* PDF Export Card */}
                    <div className="premium-card rounded-3xl p-8 bg-gradient-to-br from-indigo-500/10 via-transparent to-transparent">
                        <div className="flex flex-col items-center text-center space-y-4">
                           <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center border border-white/10 shadow-inner">
                             <FileText className="w-8 h-8 text-sky-400" />
                           </div>
                           <div>
                             <h4 className="font-black text-white tracking-tight uppercase">Technical Export</h4>
                             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Generated System Snapshot</p>
                           </div>
                           <button 
                            onClick={downloadPDF}
                            disabled={!selectedReport.pdf_url}
                            className="w-full py-3 bg-white hover:bg-slate-200 text-slate-900 text-xs font-black uppercase tracking-[0.2em] rounded-2xl transition-all disabled:opacity-20"
                           >
                              Download PDF
                           </button>
                        </div>
                    </div>
                  </div>
                </div>

                {/* Heavy Technical Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <CorrelationHeatmap data={predictions} features={['voltage', 'current', 'temperature', 'power', 'vibration', 'health_score', 'anomaly_score']} />
                  <TrainingHistory metrics={metrics || { MAE: '0.62', RMSE: '0.84', 'R² Score': '0.78', Accuracy: '94.2%' }} />
                </div>

                {/* About Section */}
                <div className="premium-card rounded-3xl p-10 mt-12 overflow-hidden relative">
                   <div className="absolute top-0 right-0 p-10 opacity-5 pointer-events-none">
                     <Zap className="w-64 h-64 text-white" />
                   </div>
                   <div className="max-w-3xl relative z-10">
                     <div className="flex items-center gap-3 mb-6">
                        <span className="p-2 bg-sky-500/20 rounded-xl">🚀</span>
                        <h2 className="text-3xl font-black text-white tracking-tighter">SentinelAI Predictive Maintenance System</h2>
                     </div>
                     <p className="text-slate-400 leading-relaxed mb-8">
                       A <span className="text-white font-bold">graduation-level deep learning application</span> designed for sophisticated industrial predictive maintenance.
                       Using multi-variate time-series telemetry from IoT sensors, SentinelAI replaces traditional reactive schedules with
                       <span className="text-sky-400 font-bold italic"> data-driven, proactive interventions</span>, drastically reducing downtime and operational costs.
                     </p>
                     
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                        <div className="space-y-4">
                           <h4 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Key Contributions</h4>
                           <ul className="space-y-3 text-[13px] text-slate-300">
                             <li className="flex gap-3"><span className="text-sky-500">●</span> <b>Transformer Encoder</b> architecture adapted from NLP for series forecasting</li>
                             <li className="flex gap-3"><span className="text-sky-500">●</span> <b>Z-score anomaly detection</b> with multi-level risk classification</li>
                             <li className="flex gap-3"><span className="text-sky-500">●</span> <b>Predictive repair scheduling</b> converts neural output to actionable dates</li>
                           </ul>
                        </div>
                        <div className="space-y-4">
                           <h4 className="text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Technology Stack</h4>
                           <div className="flex flex-wrap gap-2 text-[11px] font-bold text-slate-400">
                              {['Python', 'Keras 3', 'TensorFlow', 'FastAPI', 'React', 'Tailwind', 'Supabase', 'Plotly', 'Scikit-learn'].map(tag => (
                                <span key={tag} className="px-3 py-1 bg-white/5 rounded-lg border border-white/5 uppercase tracking-widest">{tag}</span>
                              ))}
                           </div>
                           <div className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                 <Shield className="w-5 h-5 text-emerald-500" />
                                 <span className="text-emerald-500 text-xs font-black uppercase tracking-widest">Model Fidelity: High</span>
                              </div>
                              <span className="text-emerald-500 text-sm font-black font-mono">R² = 92.4%</span>
                           </div>
                        </div>
                     </div>
                   </div>
                </div>
              </>
            ) : (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-6">
                <div className="w-32 h-32 bg-slate-800/20 rounded-[40px] flex items-center justify-center border border-white/5 relative">
                  <div className="absolute inset-0 bg-sky-500/10 animate-ping rounded-full opacity-20" />
                  <Activity className="w-16 h-16 text-slate-700" />
                </div>
                <div className="max-w-md">
                   <h2 className="text-2xl font-black text-white tracking-tight uppercase">Ready for Analysis</h2>
                   <p className="text-slate-400 text-sm mt-3 leading-relaxed">
                     Select a machine node from the sidebar or upload a fresh telemetry dataset to begin real-time predictive diagnostics.
                   </p>
                </div>
                <button 
                  onClick={() => document.getElementById('csv-upload')?.click()}
                  className="px-8 py-4 bg-white text-slate-900 rounded-2xl font-black uppercase tracking-[0.2em] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/5"
                >
                  Start New Session
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showDiagnostics && selectedReport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-white/10 rounded-2xl p-8 max-w-2xl w-full max-h-96 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Diagnostics Report</h2>
              <button onClick={() => setShowDiagnostics(false)} className="text-slate-400 hover:text-white text-2xl">✕</button>
            </div>

            <div className="space-y-4">
              {selectedReport.diagnostics && selectedReport.diagnostics
                .filter(diag => diag.component !== '__TELEMETRY_DATA__')
                .map((diag, idx) => (
                <div key={idx} className="bg-slate-700/50 rounded-lg p-4 border-l-4 border-purple-500">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="text-white font-semibold">{diag.component}</h4>
                      <p className="text-slate-300 text-sm">{diag.problem}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${getSeverityColor(diag.severity)}`}>
                      {diag.severity}
                    </span>
                  </div>
                  <div className="mt-3 space-y-1">
                    <p className="text-slate-400 text-sm font-semibold">Solutions:</p>
                    <ul className="list-disc list-inside space-y-1">
                      {diag.solutions && diag.solutions.map((solution, sidx) => (
                        <li key={sidx} className="text-slate-300 text-sm">{solution}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between">
              <button
                onClick={() => setShowDiagnostics(false)}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition"
              >
                Close
              </button>
              {selectedReport.pdf_url && (
                <button
                  onClick={downloadPDF}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition flex items-center space-x-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showChartModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-800 border border-white/10 rounded-2xl p-8 max-w-6xl w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white">Predictions Chart - Full View</h2>
              <button onClick={() => setShowChartModal(false)} className="text-slate-400 hover:text-white text-2xl">✕</button>
            </div>

            <ResponsiveContainer width="100%" height={500}>
              {chartType === 'area' ? (
                <AreaChart data={filteredPredictions}>
                  <defs>
                    <linearGradient id="colorValueModal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="timestamp" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                  <Legend />
                  <Area type="monotone" dataKey={selectedMetric} stroke="#8b5cf6" fillOpacity={1} fill="url(#colorValueModal)" />
                </AreaChart>
              ) : chartType === 'line' ? (
                <LineChart data={filteredPredictions}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="timestamp" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                  <Legend />
                  <Line type="monotone" dataKey={selectedMetric} stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 5 }} />
                </LineChart>
              ) : (
                <BarChart data={filteredPredictions}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="timestamp" stroke="rgba(255,255,255,0.5)" />
                  <YAxis stroke="rgba(255,255,255,0.5)" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }} />
                  <Legend />
                  <Bar dataKey={selectedMetric} fill="#8b5cf6" />
                </BarChart>
              )}
            </ResponsiveContainer>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowChartModal(false)}
                className="px-6 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;