import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Activity, Shield, Cpu, Zap, BarChart3, Users, List, Bell, FileText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';

export default function WelcomePage({ role, email }: { role: string; email: string }) {
  const navigate = useNavigate();
  const { t, theme } = useAppContext();
  const isDark = theme === 'dark';

  const textPrimary = isDark ? '#e2e8f0' : '#0f172a';
  const textMuted = isDark ? '#64748b' : '#64748b';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';

  const ROLE_CONFIG: Record<string, { color: string; gradient: string; label: string; desc: string; icon: React.ReactNode; path: string }> = {
    Admin: { color: 'from-red-500 to-orange-500', gradient: 'rgba(239,68,68,0.15)', label: 'System Administrator', desc: t('go_to_hub'), icon: <Shield size={28} />, path: '/admin' },
    Supervisor: { color: 'from-blue-500 to-cyan-500', gradient: 'rgba(59,130,246,0.15)', label: 'Supervisor', desc: t('go_to_hub'), icon: <BarChart3 size={28} />, path: '/supervisor' },
    Maintenance: { color: 'from-purple-500 to-violet-500', gradient: 'rgba(139,92,246,0.15)', label: 'Maintenance Engineer', desc: t('go_to_hub'), icon: <Cpu size={28} />, path: '/maintenance' },
    Operator: { color: 'from-green-500 to-emerald-500', gradient: 'rgba(34,197,94,0.15)', label: 'Operator', desc: t('go_to_hub'), icon: <Activity size={28} />, path: '/operator' },
  };

  const cfg = ROLE_CONFIG[role] || ROLE_CONFIG['Operator'];
  const [greeting, setGreeting] = useState('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting(t('good_morning'));
    else if (hour < 17) setGreeting(t('good_afternoon'));
    else setGreeting(t('good_evening'));
    setTimeout(() => setVisible(true), 50);
  }, []);

  const username = email?.split('@')[0] || 'User';

  const [stats, setStats] = useState([
    { label: t('uptime'), value: '99.9%', icon: <Zap size={16} className="text-yellow-400" /> },
    { label: t('machines'), value: '0', icon: <Cpu size={16} className="text-blue-400" /> },
    { label: t('active_users'), value: '1', icon: <Users size={16} className="text-purple-400" /> },
    { label: t('alerts_today'), value: '0', icon: <Activity size={16} className="text-red-400" /> },
  ]);

  const fetchStats = async () => {
    try {
      const token = getStoredAccessToken();
      const res = await fetch(`${API_BASE}/api/machines`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const list = data.machines || [];
        const mCount = list.length;
        // Count alerts (health < 80)
        let aCount = 0;
        list.forEach((m: any) => {
           if (m.health_score < 80) aCount++;
           if (m.diagnostics) aCount += m.diagnostics.length;
        });

        setStats(prev => [
            prev[0],
            { ...prev[1], value: mCount.toString() },
            { ...prev[2], value: (mCount > 0 ? (mCount + 2).toString() : '1') }, // Simulated users based on load
            { ...prev[3], value: aCount.toString() },
        ]);
      }
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    fetchStats();
    const iv = setInterval(fetchStats, 10000);
    return () => clearInterval(iv);
  }, []);

  const quickLinks = [
    { icon: <List size={20} />, label: t('device_list'), path: '/devices', color: '#8b5cf6', bg: 'rgba(139,92,246,0.12)', border: 'rgba(139,92,246,0.25)' },
    { icon: <Bell size={20} />, label: t('alerts'), path: '/alerts', color: '#ef4444', bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.25)' },
    { icon: <FileText size={20} />, label: t('reports'), path: '/reports', color: '#06b6d4', bg: 'rgba(6,182,212,0.10)', border: 'rgba(6,182,212,0.25)' },
  ];

  return (
    <div
      className="min-h-screen flex items-center justify-center p-8 transition-all duration-700"
      style={{ opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(20px)' }}
    >
      <div className="max-w-3xl w-full space-y-8">

        {/* Greeting header */}
        <div className="text-center space-y-3">
          <div
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold mb-2"
            style={{ background: cfg.gradient, border: `1px solid ${cfg.gradient.replace('0.15', '0.4')}` }}
          >
            <span className={`bg-gradient-to-r ${cfg.color} bg-clip-text text-transparent`}>{cfg.icon}</span>
            <span style={{ color: textPrimary }}>{cfg.label}</span>
          </div>

          <h1 className="text-5xl font-black" style={{ color: textPrimary }}>
            {greeting},{' '}
            <span className={`bg-gradient-to-r ${cfg.color} bg-clip-text text-transparent`}>{username}</span>!
          </h1>
          <p style={{ color: textMuted }} className="text-lg">{t('navigate_sidebar')}</p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map(s => (
            <div
              key={s.label}
              className="rounded-2xl p-5 text-center transition-all duration-300 hover:-translate-y-1 premium-card"
              style={{ background: cardBg, border: `1px solid ${cardBorder}`, backdropFilter: 'blur(16px)' }}
            >
              <div className="flex justify-center mb-2">{s.icon}</div>
              <div className="text-2xl font-black" style={{ color: textPrimary }}>{s.value}</div>
              <div className="text-xs font-medium mt-1 uppercase tracking-wider" style={{ color: textMuted }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Quick navigation — diagram screen flow */}
        <div className="grid grid-cols-3 gap-4">
          {quickLinks.map(ql => (
            <button
              key={ql.label}
              onClick={() => navigate(ql.path)}
              className="rounded-2xl p-5 flex flex-col items-center gap-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl premium-card"
              style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
            >
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: ql.bg, border: `1px solid ${ql.border}`, color: ql.color }}>
                {ql.icon}
              </div>
              <span className="text-sm font-bold" style={{ color: textPrimary }}>{ql.label}</span>
            </button>
          ))}
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { icon: <Activity size={22} />, title: 'AI Diagnostics', desc: 'Real-time anomaly detection and predictive failure analysis for all connected assets.', color: 'text-green-400' },
            { icon: <Cpu size={22} />, title: 'RUL Estimation', desc: 'Remaining Useful Life calculations to plan maintenance before breakdowns occur.', color: 'text-blue-400' },
            { icon: <BarChart3 size={22} />, title: 'Health Reports', desc: 'Comprehensive PDF reports with root cause analysis and actionable solutions.', color: 'text-purple-400' },
            { icon: <Zap size={22} />, title: 'Live Monitoring', desc: 'Continuous sensor data streams with instant alerts when thresholds are breached.', color: 'text-yellow-400' },
          ].map(c => (
            <div
              key={c.title}
              className="rounded-2xl p-5 flex gap-4 items-start transition-all duration-300 hover:-translate-y-1 group premium-card"
              style={{ background: cardBg, border: `1px solid ${cardBorder}`, backdropFilter: 'blur(12px)' }}
            >
              <div className={`mt-0.5 flex-shrink-0 ${c.color} opacity-80 group-hover:opacity-100 transition-opacity`}>{c.icon}</div>
              <div>
                <h3 className="font-bold mb-1" style={{ color: textPrimary }}>{c.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: textMuted }}>{c.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA button */}
        <div className="text-center">
          <button
            onClick={() => navigate(cfg.path)}
            className={`inline-flex items-center gap-3 px-8 py-4 rounded-2xl text-white font-bold text-base transition-all duration-300 bg-gradient-to-r ${cfg.color} hover:scale-105 hover:shadow-2xl`}
            style={{ boxShadow: `0 8px 32px ${cfg.gradient.replace('0.15', '0.4')}` }}
          >
            {t('go_to_hub')}
            <ArrowRight size={18} className="rtl-flip" />
          </button>
          <p className="text-xs mt-3" style={{ color: textMuted }}>{t('navigate_sidebar')}</p>
        </div>

      </div>
    </div>
  );
}
