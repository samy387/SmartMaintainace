import { Link, Outlet, useLocation } from 'react-router-dom';
import { Network, UploadCloud, Settings, LogOut, ShieldAlert, ChevronRight, Activity, Cpu, Zap, List, Bell, FileText, Sun, Moon, Globe, ChevronDown, Menu, X, Smartphone } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Language } from '../i18n/translations';
import { API_BASE } from '../config/env';
import { getStoredAccessToken } from '../utils/storedSession';
import ChatBot from './ChatBot';

const LANG_OPTIONS: { code: Language; label: string; flag: string }[] = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
];

const Orb = ({ style }: { style: React.CSSProperties }) => (
  <div className="absolute rounded-full blur-3xl pointer-events-none animate-pulse" style={style} />
);

export default function Layout({ role, email, onLogout }: { role: string; email: string; onLogout: () => void }) {
  const location = useLocation();
  const sidebarCanvasRef = useRef<HTMLCanvasElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const [time, setTime] = useState(new Date());
  const [langOpen, setLangOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const { theme, toggleTheme, language, setLanguage, t, isRTL } = useAppContext();

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      const newWidth = window.innerWidth;
      setWindowWidth(newWidth);
      // Auto-close sidebar on mobile when window gets small
      if (newWidth < 768) {
        setSidebarOpen(false);
      }
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Track sidebar state for responsive layout
  useEffect(() => {
    // Sidebar state tracked for responsive layout adjustments
  }, [sidebarOpen, windowWidth]);

  const isDark = theme === 'dark';

  // Mouse spotlight tracking
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.body.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.body.style.setProperty('--mouse-y', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Live clock
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Particle backgrounds logic
  const setupParticles = (canvas: HTMLCanvasElement | null, count: number, color: string) => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 1.5 + 0.5,
    }));
    let animId: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
      });
      particles.forEach((a, i) => particles.slice(i + 1).forEach(b => {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 100) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = color.replace('0.6', (0.15 * (1 - d / 120)).toString());
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }));
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animId);
  };

  useEffect(() => setupParticles(sidebarCanvasRef.current, 30, 'rgba(139,92,246,0.6)'), []);
  useEffect(() => { if (!isDark) return setupParticles(mainCanvasRef.current, 40, 'rgba(99,102,241,0.15)'); }, [isDark]);

  const getRoleConfig = (r: string) => {
    switch (r) {
      case 'Admin': return { color: 'from-red-500 to-orange-500', bg: 'bg-red-500/10', border: 'border-red-500/40', text: 'text-red-300', icon: '🔴' };
      case 'Supervisor': return { color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-500/10', border: 'border-blue-500/40', text: 'text-blue-300', icon: '🔵' };
      case 'Maintenance': return { color: 'from-purple-500 to-violet-500', bg: 'bg-purple-500/10', border: 'border-purple-500/40', text: 'text-purple-300', icon: '🟣' };
      case 'Operator': return { color: 'from-green-500 to-emerald-500', bg: 'bg-green-500/10', border: 'border-green-500/40', text: 'text-green-300', icon: '🟢' };
      default: return { color: 'from-slate-500 to-slate-400', bg: 'bg-slate-500/10', border: 'border-slate-500/40', text: 'text-slate-300', icon: '⚪' };
    }
  };

  const roleConfig = getRoleConfig(role);

  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const token = getStoredAccessToken();
        const res = await fetch(`${API_BASE}/api/machines`, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await res.json();
        let count = 0;
        data.machines?.forEach((m: any) => {
           const score = m.health_score ?? 100;
           
           // 1. Health alerts (Match AlertScreen.tsx lines 28-44)
           if (score < 80) {
             count++;
           }
           
           // 2. Diagnostic-based alerts (Exclude internal telemetry marker)
           if (m.diagnostics) {
             try {
               const diags = Array.from(m.diagnostics as any);
               count += diags.filter((d: any) => d && d.component !== '__TELEMETRY_DATA__').length;
             } catch (e) {
               // Fallback for non-iterables
               if (typeof m.diagnostics === 'object') {
                 const diags = Object.values(m.diagnostics);
                 count += diags.filter((d: any) => d && (d as any).component !== '__TELEMETRY_DATA__').length;
               }
             }
           }
        });
        setAlertCount(count);
      } catch (err) {
        console.error("Alert count sync error:", err);
      }
    };
    fetchCount();
    const iv = setInterval(fetchCount, 15000);
    return () => clearInterval(iv);
  }, []);

  const navItems = [
    { path: `/${role?.toLowerCase() || 'operator'}`, name: t('my_hub'), icon: <Network size={18} />, roles: ['Admin', 'Supervisor', 'Maintenance', 'Operator', 'Data Analyst'] },
    { path: '/devices', name: t('device_list'), icon: <List size={18} />, roles: ['Admin', 'Supervisor', 'Maintenance', 'Operator', 'Data Analyst'] },
    { path: '/alerts', name: t('alerts'), icon: <Bell size={18} />, roles: ['Admin', 'Supervisor', 'Maintenance', 'Operator', 'Data Analyst'], badge: alertCount },
    { path: '/reports', name: t('reports'), icon: <FileText size={18} />, roles: ['Admin', 'Supervisor', 'Maintenance', 'Operator', 'Data Analyst'] },
    { path: '/upload', name: t('upload_data'), icon: <UploadCloud size={18} />, roles: ['Admin', 'Maintenance', 'Data Analyst'] },
    { path: '/qphone', name: 'QPhone', icon: <Smartphone size={18} />, roles: ['Admin'] },
    { path: '/admin', name: t('administration'), icon: <Settings size={18} />, roles: ['Admin'] },
  ];

  return (
    <>
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-[#020617]" dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── Background Blobs (Alive Wallpaper - Light Mode Only) ── */}
      {theme === 'light' && (
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <Orb style={{ top: '10%', left: '15%', width: '400px', height: '400px', background: 'rgba(99,102,241,0.08)' }} />
          <Orb style={{ bottom: '20%', right: '10%', width: '350px', height: '350px', background: 'rgba(236,72,153,0.06)' }} />
          <Orb style={{ top: '40%', right: '25%', width: '500px', height: '500px', background: 'rgba(139,92,246,0.05)' }} />
        </div>
      )}

      {/* Mobile Menu Toggle */}
      <button
        className="md:hidden fixed top-4 z-50 p-2 rounded-lg transition-all"
        style={{ 
          [isRTL ? 'right' : 'left']: '1rem',
          background: 'var(--sidebar-bg)',
          border: '1px solid var(--sidebar-border)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}
        onClick={() => {
          setSidebarOpen(!sidebarOpen);
        }}
      >
        {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 backdrop-blur-sm"
          onClick={() => {
            setSidebarOpen(false);
          }}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative flex flex-col overflow-hidden flex-shrink-0 z-30 h-screen transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0 opacity-100' : (isRTL ? '-translate-x-full opacity-0' : '-translate-x-full opacity-0')
        } md:translate-x-0 md:opacity-100`}
        style={{
          background: 'var(--sidebar-bg)',
          borderRight: isRTL ? 'none' : '1px solid var(--sidebar-border)',
          borderLeft: isRTL ? '1px solid var(--sidebar-border)' : 'none',
          boxShadow: isRTL ? '-4px 0 30px rgba(0,0,0,0.6)' : '4px 0 30px rgba(0,0,0,0.6)',
          width: '272px',
          visibility: sidebarOpen || windowWidth >= 768 ? 'visible' : 'hidden'
        }}>
        <canvas ref={sidebarCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none opacity-40" />

        <div className="relative z-10 px-6 py-8 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center shadow-lg">
              <ShieldAlert size={20} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight leading-none uppercase gradient-text">SMARTMAINT</h1>
              <p className="text-[10px] text-purple-400 font-semibold tracking-widest uppercase mt-0.5">Predictive Platform</p>
            </div>
          </div>
        </div>

        <nav className="relative z-10 flex-1 px-3 mt-5 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item, idx) => {
            const isAllowed = item.roles.includes(role);
            const isActive = location.pathname === item.path;
            if (!isAllowed) return null;
            return (
              <Link 
                key={idx} 
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative ${isActive ? 'bg-purple-500/15 border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'hover:bg-white/5'}`}
              >
                {isActive && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-purple-500 rounded-r-full shadow-[0_0_12px_rgba(168,85,247,0.8)]" />}
                <span className={`${isActive ? 'text-purple-400 filter drop-shadow-[0_0_5px_rgba(168,85,247,0.5)]' : 'text-slate-500 group-hover:text-purple-400'}`}>{item.icon}</span>
                <span className={`text-sm font-bold ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`}>{item.name}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-[10px] font-black text-white shadow-[0_0_10px_rgba(220,38,38,0.5)] animate-bounce">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="relative z-10 p-4 border-t border-white/5">
          <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${roleConfig.color} flex items-center justify-center text-sm font-black text-white shadow-lg`}>{email?.charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <p className="text-white font-bold text-xs truncate">{email?.split('@')[0]}</p>
                <div className={`mt-0.5 text-[9px] font-black uppercase tracking-widest ${roleConfig.text}`}>{role}</div>
              </div>
            </div>
            <button onClick={onLogout} className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[10px] font-bold border border-red-500/10 tracking-widest uppercase">{t('sign_out')}</button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 relative h-full bg-slate-50 dark:bg-[#020617] z-10" style={{
          background: 'var(--bg-primary)',
          marginLeft: windowWidth >= 768 && sidebarOpen ? '272px' : '0',
          transition: 'margin-left 0.3s ease-in-out',
          width: windowWidth >= 768 && sidebarOpen ? 'calc(100% - 272px)' : '100%'
        }}>

        <header
          className="h-16 flex items-center justify-between px-4 md:px-8 z-20 sticky top-0 transition-all duration-300"
          style={{
            background: isDark ? 'rgba(2,6,23,0.7)' : 'rgba(241,245,249,0.8)',
            backdropFilter: 'blur(20px)',
            borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(139,92,246,0.2)',
            boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.4)' : '0 4px 20px rgba(79,70,229,0.08)'
          }}
        >
          <div className="flex-1 flex items-center px-2 md:px-4 overflow-hidden">
             <div className="flex items-center gap-3">
               <span className="relative flex h-2.5 w-2.5">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                 <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
               </span>
               <span className={`text-[10px] font-black uppercase tracking-[0.2em] whitespace-nowrap ${isDark ? 'text-emerald-500' : 'text-emerald-600'}`}>{t('systems_online')}</span>
             </div>
             
             {/* Tech Ticker - Hidden on Mobile */}
             <div className="hidden lg:flex ml-8 flex-1 relative overflow-hidden h-6">
                <div className="absolute inset-0 flex items-center whitespace-nowrap animate-[ticker_30s_linear_infinite] hover:[animation-play-state:paused]">
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-purple-400 font-bold">SYS_LOAD:</span> 42%</span>
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-emerald-400 font-bold">THROUGHPUT:</span> 1.2GB/s</span>
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-pink-400 font-bold">UPTIME:</span> 99.98%</span>
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-amber-400 font-bold">TEMP:</span> 24°C</span>
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-blue-400 font-bold">LATENCY:</span> 12ms</span>
                   {/* Loop */}
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-purple-400 font-bold">SYS_LOAD:</span> 42%</span>
                   <span className="text-[10px] font-mono text-slate-500 mx-4"><span className="text-emerald-400 font-bold">THROUGHPUT:</span> 1.2GB/s</span>
                </div>
             </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3">
            <div className={`flex items-center p-1 rounded-xl border shadow-sm transition-all ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/90 border-slate-300'}`}>
              <div className="relative">
                <button onClick={() => setLangOpen(!langOpen)} className={`p-2 rounded-lg transition-all flex items-center gap-2 ${isDark ? 'text-indigo-400 hover:bg-white/10' : 'text-indigo-700 hover:bg-indigo-50'}`}>
                  <Globe size={16} />
                  <span className="hidden sm:inline text-[10px] font-black uppercase tracking-wider">{language}</span>
                  <ChevronDown size={12} className={`transition-transform duration-300 ${langOpen ? 'rotate-180' : ''}`} />
                </button>
                {langOpen && (
                  <div className={`absolute top-full mt-2 right-0 w-40 rounded-xl shadow-2xl border py-1 z-50 overflow-hidden ${isDark ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}>
                    {LANG_OPTIONS.map(l => (
                      <button key={l.code} onClick={() => { setLanguage(l.code); setLangOpen(false); }} className={`w-full flex items-center gap-2 px-4 py-2.5 text-[10px] font-bold transition-all ${isDark ? 'text-slate-400 hover:bg-white/5' : 'text-slate-600 hover:bg-slate-50'} ${language === l.code ? (isDark ? 'text-indigo-400' : 'text-indigo-600') : ''}`}>
                        <span>{l.flag}</span> <span className="hidden sm:inline">{l.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className={`w-px h-4 mx-1 ${isDark ? 'bg-white/10' : 'bg-slate-300'}`} />
              <button onClick={toggleTheme} className={`p-2 rounded-lg transition-all ${isDark ? 'text-slate-200 hover:bg-white/10' : 'text-indigo-900 hover:bg-indigo-50'}`}>
                {isDark ? <Sun size={18} className="text-amber-500" /> : <Moon size={18} className="text-indigo-600" />}
              </button>
            </div>
          </div>
        </header>

        <div className="p-4 md:p-10 relative z-10 custom-scrollbar overflow-y-auto">
          <Outlet />
        </div>
      </main>
    </div>

    {/* ChatBot Assistant - Rendered at root level to be above all overlays */}
    <ChatBot />
    </>
  );
}
