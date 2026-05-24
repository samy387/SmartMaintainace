import { Activity, Power, AlertCircle, Search } from 'lucide-react';
import { useState } from 'react';
import { useAppContext } from '../context/AppContext';

export default function OperatorDashboard() {
  const [status, setStatus] = useState('Online');
  const [searchQuery, setSearchQuery] = useState('');
  const { theme } = useAppContext();
  const isDark = theme === 'dark';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const textPrimary = isDark ? '#e2e8f0' : '#4338ca'; // Blue-Purple (Indigo 700)
  const textMuted = isDark ? '#64748b' : '#6366f1'; // Lighter Indigo

  return (
    <div className="min-h-screen p-8 page-enter" style={{ background: 'var(--bg-primary)' }}>
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 p-4 rounded-xl premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg">
            <Activity size={20} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">Operator Station</h1>
        </div>
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search logs, observations..."
            className="pl-9 pr-8 py-2 rounded-xl text-sm outline-none w-56"
            style={{
              background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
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
      </header>

      <div className="max-w-xl mx-auto space-y-6">
        <div className="p-8 rounded-xl premium-card text-center" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 ${status === 'Online' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            <Power className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold mb-2" style={{ color: textPrimary }}>My Machine is {status}</h2>

          <div className="flex justify-center space-x-4 mt-8">
            <button
              onClick={() => setStatus('Online')}
              className={`px-6 py-3 rounded-xl font-bold transition-all ${status === 'Online' ? 'text-white' : 'text-slate-400 hover:text-white'}`}
              style={{ background: status === 'Online' ? 'linear-gradient(135deg, #16a34a, #059669)' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'), border: `1px solid ${status === 'Online' ? 'rgba(34,197,94,0.4)' : cardBorder}` }}
            >
              Start Production
            </button>
            <button
              onClick={() => setStatus('Offline')}
              className={`px-6 py-3 rounded-xl font-bold transition-all ${status === 'Offline' ? 'text-white' : 'text-slate-400 hover:text-white'}`}
              style={{ background: status === 'Offline' ? 'linear-gradient(135deg, #dc2626, #b91c1c)' : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'), border: `1px solid ${status === 'Offline' ? 'rgba(239,68,68,0.4)' : cardBorder}` }}
            >
              Stop / Emergency
            </button>
          </div>
        </div>

        <div className="p-6 rounded-xl premium-card" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          <h3 className="font-semibold mb-4 text-orange-400 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" /> Log Observation
          </h3>
          <textarea
            placeholder="Type any unusual noises or issues..."
            className="w-full rounded-lg p-3 h-24 mb-4 text-sm focus:outline-none resize-none"
            style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)', border: `1px solid ${cardBorder}`, color: textPrimary }}
          />
          <button className="w-full py-2.5 rounded-xl text-white font-bold text-sm" style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)' }}>
            Submit Observation
          </button>
        </div>
      </div>
    </div>
  );
}
