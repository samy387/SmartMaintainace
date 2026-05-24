import { useState, useEffect, useRef } from 'react';
import { TrendingUp, RefreshCw, Mail, Lock, User, Phone, ChevronDown, ArrowRight, Shield, Globe, Moon, Sun, Eye, EyeOff } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { Language } from '../i18n/translations';
import { API_BASE, SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/env';

const Orb = ({ style }: { style: React.CSSProperties }) => (
  <div className="absolute rounded-full blur-3xl pointer-events-none animate-pulse" style={style} />
);

const LANG_OPTIONS: { code: Language; label: string; flag: string }[] = [
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
];

export default function Auth({ setSession }: { setSession: (s: any) => void }) {
  const { theme, toggleTheme, language, setLanguage, t, isRTL } = useAppContext();
  const isDark = theme === 'dark';

  const [authView, setAuthView] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Operator');
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{email?: boolean; password?: boolean; fullName?: boolean; phoneNumber?: boolean}>({});
  const [fieldErrorMessages, setFieldErrorMessages] = useState<{email?: string; password?: string; fullName?: string; phoneNumber?: string}>({});
  const [shake, setShake] = useState(false);
  const [focusedField, setFocusedField] = useState('');
  const [langOpen, setLangOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);

  // Email validation regex
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email.trim());
  };

  // Password validation (min 6 chars, at least 1 letter and 1 number)
  const isValidPassword = (password: string): boolean => {
    return password.length >= 6 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
  };

  // Full name validation (min 2 chars, only letters and spaces)
  const isValidName = (name: string): boolean => {
    return name.trim().length >= 2 && /^[a-zA-Z\s]+$/.test(name.trim());
  };

  // Phone validation (min 10 digits)
  const isValidPhone = (phone: string): boolean => {
    const digitsOnly = phone.replace(/\D/g, '');
    return digitsOnly.length >= 10;
  };

  // Validate all fields
  const validateFields = (): boolean => {
    const errors: typeof fieldErrors = {};
    const messages: typeof fieldErrorMessages = {};
    let isValid = true;

    // Email validation
    if (!email.trim()) {
      errors.email = true;
      messages.email = 'Email is required';
      isValid = false;
    } else if (!isValidEmail(email)) {
      errors.email = true;
      messages.email = 'Please enter a valid email address';
      isValid = false;
    }

    // Password validation
    if (!password) {
      errors.password = true;
      messages.password = 'Password is required';
      isValid = false;
    } else if (password.length < 6) {
      errors.password = true;
      messages.password = 'Password must be at least 6 characters';
      isValid = false;
    } else if (!isValidPassword(password)) {
      errors.password = true;
      messages.password = 'Password must contain at least 1 letter and 1 number';
      isValid = false;
    }

    // Signup extra validations
    if (authView === 'signup') {
      if (!fullName.trim()) {
        errors.fullName = true;
        messages.fullName = 'Full name is required';
        isValid = false;
      } else if (!isValidName(fullName)) {
        errors.fullName = true;
        messages.fullName = 'Please enter a valid name (letters only)';
        isValid = false;
      }

      if (!phoneNumber.trim()) {
        errors.phoneNumber = true;
        messages.phoneNumber = 'Phone number is required';
        isValid = false;
      } else if (!isValidPhone(phoneNumber)) {
        errors.phoneNumber = true;
        messages.phoneNumber = 'Please enter a valid phone number (min 10 digits)';
        isValid = false;
      }
    }

    setFieldErrors(errors);
    setFieldErrorMessages(messages);
    
    if (!isValid) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
    
    return isValid;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      document.body.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.body.style.setProperty('--mouse-y', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const pts: { x: number; y: number; vx: number; vy: number; r: number }[] = Array.from({ length: 50 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.5,
      vy: (Math.random() - 0.5) * 0.5,
      r: Math.random() * 1.5 + 0.5,
    }));

    let animId: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pts.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? 'rgba(167,139,250,0.6)' : 'rgba(99,102,241,0.3)';
        ctx.fill();
      });
      pts.forEach((a, i) => pts.slice(i + 1).forEach(b => {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 100) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = isDark ? `rgba(167,139,250,${0.2 * (1 - d / 100)})` : `rgba(99,102,241,${0.15 * (1 - d / 100)})`;
          ctx.lineWidth = 0.5; ctx.stroke();
        }
      }));
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animId);
  }, [isDark]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleAuth = async () => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      setError('System configuration error: Missing Supabase keys in environment.');
      return;
    }
    
    // Validate fields first
    if (!validateFields()) {
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      if (authView === 'signup') {
        const res = await fetch(`${API_BASE}/api/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            role,
            full_name: fullName.trim(),
            phone_number: phoneNumber.replace(/\s/g, ''),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || 'Signup failed');
        const assignedRole = typeof data.role === 'string' ? data.role : role;
        const loginRes = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const loginData = await loginRes.json();
        if (!loginRes.ok) throw new Error(loginData.error_description || 'Login failed after signup');
        // Store role with session
        const sessionWithRole = { ...loginData, user: { ...loginData.user, role: assignedRole } };
        sessionStorage.setItem('session', JSON.stringify(sessionWithRole));
        setSession(sessionWithRole);
      } else {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
          method: 'POST',
          headers: { 'apikey': SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error_description || 'Login failed');
        // Real role comes from App.fetchRole → /api/get_my_role (do not guess from email)
        const sessionWithRole = { ...data, user: { ...data.user } };
        sessionStorage.setItem('session', JSON.stringify(sessionWithRole));
        setSession(sessionWithRole);
      }
    } catch (e: any) {
      setError(e.message);
      // Trigger shake animation and red glow on fields
      setShake(true);
      setFieldErrors({ email: true, password: true });
      // Remove red glow after 2 seconds
      setTimeout(() => {
        setFieldErrors({});
      }, 2000);
      // Remove shake after animation completes
      setTimeout(() => {
        setShake(false);
      }, 500);
    }
    setLoading(false);
  };


  const inputClass = (field: 'email' | 'password' | 'name' | 'phone' | 'role') => {
    const hasError = fieldErrors[field as keyof typeof fieldErrors];
    return `
      w-full pl-10 pr-4 py-3 rounded-xl text-sm font-medium outline-none transition-all duration-300
      ${isDark ? 'text-white placeholder:text-slate-500 bg-white/5' : 'text-slate-900 placeholder:text-slate-400 bg-slate-50'}
      
      /* Error state - red glow */
      ${hasError 
        ? 'border-red-500/70 shadow-[0_0_20px_rgba(239,68,68,0.4)] animate-pulse' 
        : (isDark ? 'border-white/10 hover:border-white/20' : 'border-slate-200 hover:border-slate-300')
      }
      
      /* Focus state - only if no error */
      ${!hasError && focusedField === field 
        ? (isDark ? 'border-purple-500/70 shadow-[0_0_20px_rgba(139,92,246,0.15)]' : 'border-indigo-500/70 shadow-[0_0_20px_rgba(99,102,241,0.15)]') 
        : ''
      }
    `;
  };

  return (
    <>
      {/* Shake Animation Styles */}
      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
          20%, 40%, 60%, 80% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
        }
        @keyframes errorGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(239,68,68,0.4); }
          50% { box-shadow: 0 0 30px rgba(239,68,68,0.6); }
        }
        .animate-error-glow {
          animation: errorGlow 1s ease-in-out infinite;
        }
      `}</style>

    <div className={`min-h-screen flex overflow-hidden transition-colors duration-700 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>

      {/* ── Full-page animated background ── */}
      <div className="absolute inset-0 w-full h-full overflow-hidden"
        style={{ background: isDark ? 'linear-gradient(135deg, #0d0520 0%, #080318 50%, #050112 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}>

        {/* Animated orbs */}
        {isDark ? (
          <>
            <Orb style={{ width: 500, height: 500, top: '-10%', left: '-5%', background: 'rgba(139,92,246,0.12)', animationDuration: '8s' }} />
            <Orb style={{ width: 400, height: 400, top: '20%', right: '-10%', background: 'rgba(236,72,153,0.10)', animationDuration: '11s', animationDelay: '2s' }} />
            <Orb style={{ width: 350, height: 350, bottom: '-10%', left: '30%', background: 'rgba(99,102,241,0.08)', animationDuration: '15s', animationDelay: '1s' }} />
          </>
        ) : (
          <>
            <Orb style={{ width: 500, height: 500, top: '5%', left: '10%', background: 'rgba(99,102,241,0.06)', animationDuration: '30s' }} />
            <Orb style={{ width: 400, height: 400, bottom: '10%', right: '5%', background: 'rgba(236,72,153,0.05)', animationDuration: '25s' }} />
            <Orb style={{ width: 300, height: 300, top: '40%', left: '60%', background: 'rgba(139,92,246,0.04)', animationDuration: '20s' }} />
          </>
        )}

        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        <div className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent ${isDark ? 'via-purple-500/60' : 'via-indigo-500/40'} to-transparent`} />
      </div>

      {/* ── Left: Branding panel ── */}
      <div className="hidden lg:flex w-1/2 relative flex-col items-center justify-center">
        <div className="relative z-10 text-center px-12 max-w-sm">
          <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center mx-auto mb-6 shadow-2xl ${isDark ? 'shadow-purple-900/50' : 'shadow-indigo-200'}`}>
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
          <h1 className={`text-4xl font-black mb-3 leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>SMARTMAINT</h1>
          <p className={`font-semibold tracking-widest text-xs uppercase mb-6 ${isDark ? 'text-purple-300' : 'text-indigo-600'}`}>Predictive Maintenance Platform</p>
          <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Monitor, predict, and prevent equipment failures with cutting-edge AI insights — in real time.
          </p>
        </div>
      </div>

      {/* ── Right: Auth form ── */}
      <div className="flex-1 flex items-center justify-center p-6 relative">

        <div className={`absolute top-5 z-20 ${isRTL ? 'left-5' : 'right-5'}`}>
          <div className={`flex items-center p-1 rounded-xl border shadow-sm transition-all ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/90 border-slate-300'}`}>
            <div className="relative" ref={langMenuRef}>
              <button
                onClick={() => setLangOpen(!langOpen)}
                className={`px-2.5 py-2 rounded-lg transition-all flex items-center gap-1.5 ${isDark ? 'text-indigo-300 hover:bg-white/10' : 'text-indigo-700 hover:bg-indigo-50'}`}
                aria-label="Translation selector"
              >
                <Globe size={14} />
                <span className="text-[10px] font-black uppercase tracking-wider">TRANSLATION</span>
                <ChevronDown size={12} className={`transition-transform duration-300 ${langOpen ? 'rotate-180' : ''}`} />
              </button>
              {langOpen && (
                <div className={`absolute top-full mt-2 w-44 rounded-xl shadow-2xl border py-1 z-50 overflow-hidden ${isRTL ? 'left-0' : 'right-0'} ${isDark ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}>
                  {LANG_OPTIONS.map(l => (
                    <button
                      key={l.code}
                      onClick={() => { setLanguage(l.code); setLangOpen(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 text-[10px] font-bold transition-all ${isDark ? 'text-slate-400 hover:bg-white/5' : 'text-slate-600 hover:bg-slate-50'} ${language === l.code ? (isDark ? 'text-indigo-300' : 'text-indigo-600') : ''}`}
                    >
                      <span className="flex items-center gap-2">
                        <span>{l.flag}</span>
                        <span>{l.label}</span>
                      </span>
                      {language === l.code && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className={`w-px h-4 mx-1 ${isDark ? 'bg-white/10' : 'bg-slate-300'}`} />
            <button
              onClick={toggleTheme}
              className={`px-2.5 py-2 rounded-lg transition-all flex items-center gap-1.5 ${isDark ? 'text-slate-200 hover:bg-white/10' : 'text-indigo-900 hover:bg-indigo-50'}`}
              aria-label="Mood switch"
            >
              {isDark ? <Sun size={16} className="text-amber-500" /> : <Moon size={16} className="text-indigo-600" />}
              <span className="text-[10px] font-black uppercase tracking-wider">MOOD</span>
            </button>
          </div>
        </div>

        <div className={`w-full max-w-md relative z-10 ${shake ? 'animate-shake' : ''}`}>
          <div className={`rounded-2xl p-8 space-y-6 transition-all duration-300 ${error ? 'animate-error-glow' : ''}`} style={{
            background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)',
            border: error ? '1px solid rgba(239,68,68,0.5)' : (isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.05)'),
            backdropFilter: 'blur(24px)',
            boxShadow: isDark ? '0 32px 80px rgba(0,0,0,0.5)' : '0 20px 40px rgba(0,0,0,0.05)',
          }}>

            <div className="text-center">
              <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 items-center justify-center mb-4 shadow-lg shadow-purple-900/40">
                <Shield className="w-7 h-7 text-white" />
              </div>
              <h2 className={`text-2xl font-black ${isDark ? 'text-white' : 'text-indigo-900'}`}>
                {authView === 'login' ? 'Welcome to SmartMaint System' : 'Create Account'}
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                {authView === 'login' ? 'Sign in to access your workspace' : 'Join the predictive maintenance platform'}
              </p>
            </div>

            <div className="flex rounded-xl p-1" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', border: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(0,0,0,0.05)' }}>
              {['login', 'signup'].map(v => (
                <button
                  key={v}
                  onClick={() => { setAuthView(v); setError(''); setFieldErrors({}); setShake(false); }}
                  className="flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-300"
                  style={authView === v ? {
                    background: isDark ? 'linear-gradient(135deg, rgba(139,92,246,0.4), rgba(236,72,153,0.3))' : 'linear-gradient(135deg, #6366f1, #a855f7)',
                    color: 'white',
                    boxShadow: '0 2px 12px rgba(139,92,246,0.25)',
                  } : { color: isDark ? 'rgba(148,163,184,1)' : 'rgba(100,116,139,1)' }}
                >
                  {v === 'login' ? t('log_in') : t('sign_up')}
                </button>
              ))}
            </div>

            {error && (
              <div className="p-3 rounded-xl text-red-300 text-sm flex items-center gap-2" style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>
                <span className="text-red-400">⚠</span> {error}
              </div>
            )}

            <div className="space-y-3">
              {/* Email Field */}
              <div className="relative">
                <Mail 
                  size={15} 
                  className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${fieldErrors.email ? 'text-red-500' : 'text-slate-500'}`} 
                />
                <input
                  type="email" 
                  placeholder="Email Address" 
                  value={email}
                  onChange={e => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors(prev => ({ ...prev, email: false }));
                      setFieldErrorMessages(prev => ({ ...prev, email: undefined }));
                    }
                  }}
                  onFocus={() => setFocusedField('email')} 
                  onBlur={() => setFocusedField('')}
                  className={inputClass('email')}
                />
              </div>
              {fieldErrors.email && fieldErrorMessages.email && (
                <p className="text-red-400 text-xs ml-1 -mt-2 animate-pulse">{fieldErrorMessages.email}</p>
              )}

              {/* Password Field with Toggle */}
              <div className="relative">
                <Lock 
                  size={15} 
                  className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${fieldErrors.password ? 'text-red-500' : 'text-slate-500'}`} 
                />
                <input
                  type={showPassword ? "text" : "password"} 
                  placeholder="Password" 
                  value={password}
                  onChange={e => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors(prev => ({ ...prev, password: false }));
                      setFieldErrorMessages(prev => ({ ...prev, password: undefined }));
                    }
                  }}
                  onFocus={() => setFocusedField('password')} 
                  onBlur={() => setFocusedField('')}
                  className={`${inputClass('password')} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-400 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && fieldErrorMessages.password && (
                <p className="text-red-400 text-xs ml-1 -mt-2 animate-pulse">{fieldErrorMessages.password}</p>
              )}

              {authView === 'signup' && (
                <>
                  {/* Full Name Field */}
                  <div className="relative">
                    <User size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${fieldErrors.fullName ? 'text-red-500' : 'text-slate-500'}`} />
                    <input
                      type="text" 
                      placeholder="Full Name" 
                      value={fullName}
                      onChange={e => {
                        setFullName(e.target.value);
                        if (fieldErrors.fullName) {
                          setFieldErrors(prev => ({ ...prev, fullName: false }));
                          setFieldErrorMessages(prev => ({ ...prev, fullName: undefined }));
                        }
                      }}
                      onFocus={() => setFocusedField('name')} 
                      onBlur={() => setFocusedField('')}
                      className={inputClass('name')}
                    />
                  </div>
                  {fieldErrors.fullName && fieldErrorMessages.fullName && (
                    <p className="text-red-400 text-xs ml-1 -mt-2 animate-pulse">{fieldErrorMessages.fullName}</p>
                  )}

                  {/* Phone Number Field */}
                  <div className="relative">
                    <Phone size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors duration-300 ${fieldErrors.phoneNumber ? 'text-red-500' : 'text-slate-500'}`} />
                    <input
                      type="text"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="Phone Number" 
                      value={phoneNumber}
                      onChange={e => {
                        setPhoneNumber(e.target.value);
                        if (fieldErrors.phoneNumber) {
                          setFieldErrors(prev => ({ ...prev, phoneNumber: false }));
                          setFieldErrorMessages(prev => ({ ...prev, phoneNumber: undefined }));
                        }
                      }}
                      onFocus={() => setFocusedField('phone')} 
                      onBlur={() => setFocusedField('')}
                      className={inputClass('phone')}
                    />
                  </div>
                  {fieldErrors.phoneNumber && fieldErrorMessages.phoneNumber && (
                    <p className="text-red-400 text-xs ml-1 -mt-2 animate-pulse">{fieldErrorMessages.phoneNumber}</p>
                  )}

                  <div className="relative">
                    <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <select
                      value={role} onChange={e => setRole(e.target.value)}
                      onFocus={() => setFocusedField('role')} onBlur={() => setFocusedField('')}
                      className={`${inputClass('role')} pl-4 pr-8 appearance-none cursor-pointer`}
                    >
                      <option value="Operator">Operator</option>
                      <option value="Maintenance">Maintenance Engineer</option>
                      <option value="Supervisor">Supervisor</option>
                      <option value="Data Analyst">Data Analyst</option>
                    </select>
                  </div>
                </>
              )}

              <button
                onClick={handleAuth} disabled={loading}
                className="w-full py-3.5 rounded-xl text-white font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 mt-1 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #7c3aed, #db2777)',
                }}
              >
                {loading
                  ? <RefreshCw className="w-4 h-4 animate-spin" />
                  : <><span>{authView === 'signup' ? t('create_account_btn') : t('sign_in')}</span><ArrowRight size={16} /></>
                }
              </button>
            </div>

            <p className={`text-center text-xs ${isDark ? 'text-slate-600' : 'text-slate-500'}`}>
              {authView === 'login'
                ? <>{t('no_account')}{' '}<button onClick={() => setAuthView('signup')} className="text-purple-500 hover:text-purple-400 font-semibold transition-colors">{t('sign_up_free')}</button></>
                : <>{t('already_registered')}{' '}<button onClick={() => setAuthView('login')} className="text-purple-500 hover:text-purple-400 font-semibold transition-colors">{t('log_in')}</button></>
              }
            </p>
          </div>

          <p className="text-center text-xs text-slate-600 mt-5">
            Secured by <span className="text-purple-500 font-semibold">Supabase Auth</span> · SMARTMAINT Platform
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
