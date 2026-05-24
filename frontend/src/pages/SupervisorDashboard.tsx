import { BarChart3, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

export default function SupervisorDashboard() {
  const navigate = useNavigate();
  const { theme } = useAppContext();
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';

  const kpis = [
    { label: 'Overall Plant Health', value: '92%', color: 'text-green-400' },
    { label: 'Machines Critical', value: '1', color: 'text-red-400' },
    { label: 'Avg RUL (Days)', value: '45', color: 'text-blue-400' },
  ];

  return (
    <div className="min-h-screen p-8 page-enter" style={{ background: 'var(--bg-primary)' }}>
      <header className="flex justify-between items-center mb-8 p-4 rounded-xl premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-600 to-emerald-600 flex items-center justify-center shadow-lg">
            <BarChart3 size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-400">Supervisor KPI Hub</h1>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {kpis.map(k => (
          <div key={k.label} className="premium-card p-6 rounded-xl" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
            <h3 className="text-sm mb-1" style={{ color: textMuted }}>{k.label}</h3>
            <div className={`text-3xl font-bold ${k.color}`}>{k.value}</div>
          </div>
        ))}
        <div className="premium-card p-6 rounded-xl flex items-center justify-center" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          <button className="flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors">
            <Download size={18} />
            <span className="font-semibold">Export KPI Report</span>
          </button>
        </div>
      </div>

      <div className="premium-card p-6 rounded-xl" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold" style={{ color: textPrimary }}>Machine Fleet</h2>
          <button onClick={() => navigate('/devices')} className="text-sm px-4 py-2 rounded-lg transition-all font-semibold" style={{ background: 'rgba(139,92,246,0.15)', border: '1px solid rgba(139,92,246,0.3)', color: '#a78bfa' }}>
            View Device List
          </button>
        </div>
        <p style={{ color: textMuted }}>Select a machine to see detailed time-series charts and generate specific PDF reports.</p>
      </div>
    </div>
  );
}
