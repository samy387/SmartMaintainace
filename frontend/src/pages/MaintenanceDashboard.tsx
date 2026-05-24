import { AlertTriangle, Wrench, CheckCircle, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';

export default function MaintenanceDashboard() {
  const navigate = useNavigate();
  const { theme } = useAppContext();
  const isDark = theme === 'dark';
  const cardBg    = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder= isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted   = isDark ? '#64748b' : '#64748b';

  return (
    <div className="min-h-screen p-8 page-enter" style={{ background: 'var(--bg-primary)' }}>
      <header className="flex justify-between items-center mb-8 p-4 rounded-xl premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center shadow-lg">
            <Wrench size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">Maintenance Console</h1>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="premium-card p-6 rounded-xl border-l-4 border-l-red-500" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          <AlertTriangle className="w-8 h-8 text-red-500 mb-4" />
          <h2 className="text-xl font-semibold mb-2" style={{ color: textPrimary }}>Active Alerts</h2>
          <ul className="space-y-2 mt-4 text-sm">
            <li className="flex justify-between items-center p-2 rounded" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}>
              <span style={{ color: textMuted }}>High Vibration - Machine A</span>
              <button onClick={() => navigate('/device/sample_machine')} className="text-blue-400 hover:underline text-sm">Inspect</button>
            </li>
          </ul>
        </div>

        <div className="premium-card p-6 rounded-xl border-l-4 border-l-yellow-500" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          <Clock className="w-8 h-8 text-yellow-500 mb-4" />
          <h2 className="text-xl font-semibold mb-2" style={{ color: textPrimary }}>Maintenance To-do</h2>
          <ul className="space-y-2 mt-4 text-sm">
            <li className="flex items-center space-x-2">
              <input type="checkbox" className="rounded bg-slate-700 text-purple-600" />
              <span style={{ color: textMuted }}>Lubricate bearings (Machine C)</span>
            </li>
            <li className="flex items-center space-x-2">
              <input type="checkbox" className="rounded bg-slate-700 text-purple-600" />
              <span style={{ color: textMuted }}>Calibrate position sensor (Machine B)</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
