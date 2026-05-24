import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useAppContext } from '../context/AppContext';
import { API_BASE } from '../config/env';
import { Copy, Check, RefreshCw, Globe, Wifi, Wrench, Zap } from 'lucide-react';

export default function QPhone() {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';

  const [serverUrl, setServerUrl] = useState('');
  const [qrValue, setQrValue] = useState('');
  const [copied, setCopied] = useState(false);
  const [accessMode, setAccessMode] = useState<'local' | 'global'>('local');
  const [ngrokUrl, setNgrokUrl] = useState('');
  const [ngrokStatus, setNgrokStatus] = useState<'idle' | 'starting' | 'running'>('idle');
  const [localIp, setLocalIp] = useState('');

  // Get server URL on mount
  useEffect(() => {
    const getUrl = async () => {
      try {
        // Try to get local IP from backend
        const res = await fetch(`${API_BASE}/api/public-url`);
        const data = await res.json();

        if (data.local_ip && data.local_ip !== '127.0.0.1') {
          setLocalIp(data.local_ip);
          const url = `http://${data.local_ip}:${data.port || window.location.port || '5176'}`;
          setServerUrl(url);
          setQrValue(url);
        } else {
          // Fallback to current URL
          const hostname = window.location.hostname;
          const port = window.location.port || '5176';
          const protocol = window.location.protocol;
          const url = `${protocol}//${hostname}:${port}`;
          setServerUrl(url);
          setQrValue(url);
        }
      } catch {
        // Fallback
        const hostname = window.location.hostname;
        const port = window.location.port || '5176';
        const protocol = window.location.protocol;
        const url = `${protocol}//${hostname}:${port}`;
        setServerUrl(url);
        setQrValue(url);
      }
    };

    getUrl();

    // Check ngrok status periodically
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/ngrok_status`);
        const data = await res.json();
        if (data.running && data.url) {
          setNgrokUrl(data.url);
          setNgrokStatus('running');
        } else {
          setNgrokStatus('idle');
        }
      } catch {
        // Silent fail
      }
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Update QR when mode changes
  useEffect(() => {
    if (accessMode === 'global' && ngrokUrl) {
      setQrValue(ngrokUrl);
    } else {
      setQrValue(serverUrl);
    }
  }, [accessMode, ngrokUrl, serverUrl]);

  const handleCopy = () => {
    navigator.clipboard.writeText(qrValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRefresh = () => {
    const timestamp = Date.now();
    setQrValue(`${accessMode === 'global' && ngrokUrl ? ngrokUrl : serverUrl}?t=${timestamp}`);
  };

  const startGlobal = async () => {
    setAccessMode('global');
    setNgrokStatus('starting');
    
    try {
      const port = window.location.port || '5176';
      const res = await fetch(`${API_BASE}/api/start_ngrok`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ port: parseInt(port) })
      });
      const data = await res.json();
      
      if (data.url) {
        setNgrokUrl(data.url);
        setNgrokStatus('running');
      } else {
        setNgrokStatus('idle');
        alert('Failed to start ngrok: ' + (data.error || 'Unknown error'));
      }
    } catch {
      setNgrokStatus('idle');
      alert('Cannot connect to server. Make sure backend is running.');
    }
  };

  const stopGlobal = async () => {
    try {
      await fetch(`${API_BASE}/api/stop_ngrok`, { method: 'POST' });
      setNgrokUrl('');
      setNgrokStatus('idle');
      setAccessMode('local');
    } catch {
      // Silent fail
    }
  };

  const isLocalhost = serverUrl.includes('localhost') || serverUrl.includes('127.0.0.1');


  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6" style={{ background: 'var(--bg-primary)' }}>

      {/* Mode Toggle */}
      <div className="flex gap-2 mb-6 p-1.5 rounded-xl" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)' }}>
        <button
          onClick={() => setAccessMode('local')}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all"
          style={{
            background: accessMode === 'local' ? (isDark ? 'rgba(99,102,241,0.3)' : 'rgba(99,102,241,0.2)') : 'transparent',
            color: accessMode === 'local' ? '#818cf8' : (isDark ? '#94a3b8' : '#64748b')
          }}
        >
          <Wifi size={16} />
          Local
        </button>
        <button
          onClick={() => accessMode === 'global' ? stopGlobal() : startGlobal()}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all"
          style={{
            background: accessMode === 'global' ? (isDark ? 'rgba(34,197,94,0.3)' : 'rgba(34,197,94,0.2)') : 'transparent',
            color: accessMode === 'global' ? '#22c55e' : (isDark ? '#94a3b8' : '#64748b')
          }}
        >
          <Globe size={16} />
          {accessMode === 'global' ? 'Stop Global' : 'Start Global'}
        </button>
      </div>

      {/* Info Badge */}
      <div className="mb-4 px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2"
        style={{
          background: accessMode === 'global' ? (isDark ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.15)') : (isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.15)'),
          color: accessMode === 'global' ? '#22c55e' : '#818cf8',
          border: `1px solid ${accessMode === 'global' ? 'rgba(34,197,94,0.3)' : 'rgba(99,102,241,0.3)'}`
        }}>
        {accessMode === 'global' ? '🌍 Global Access - Anyone can scan' : '🏠 Local Network - Same WiFi only'}
      </div>

      {/* Global Mode - ngrok (No Warning Page) */}
      {accessMode === 'global' && (
        <div className="mb-4 p-4 rounded-xl w-full max-w-md"
          style={{ background: isDark ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)' }}>
          
          {ngrokUrl ? (
            <div className="space-y-2 text-center">
              <p className="text-xs text-emerald-400 font-semibold flex items-center justify-center gap-1">
                <Zap size={14} className="animate-pulse" />
                ⚡ ngrok Connected - No Warning Page!
              </p>
              <code className="block w-full text-sm font-mono p-2.5 rounded-lg truncate"
                style={{ background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)', color: '#22c55e' }}>
                {ngrokUrl}
              </code>
              <p className="text-xs text-slate-500">Scan opens directly - no IP verification needed</p>
            </div>
          ) : ngrokStatus === 'starting' ? (
            <div className="space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-emerald-400 font-semibold">
                <Wrench size={18} className="animate-spin" />
                <span className="text-sm">Starting ngrok...</span>
              </div>
              <p className="text-xs text-slate-500">Connecting tunnel, please wait</p>
            </div>
          ) : null}
        </div>
      )}

      {/* Warning for localhost */}
      {accessMode === 'local' && isLocalhost && (
        <div className="mb-4 px-4 py-3 rounded-xl text-xs text-amber-400 text-center max-w-sm"
          style={{ background: isDark ? 'rgba(251,191,36,0.1)' : 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)' }}>
          ⚠️ You&apos;re on localhost. Use this URL for mobile:<br />
          <code className="font-mono text-indigo-400">http://{localIp || 'YOUR_IP'}:{window.location.port || '5176'}</code>
        </div>
      )}

      {/* QR Code - Clean & Centered */}
      <div className="relative">
        <div
          className="p-6 md:p-8 rounded-3xl shadow-2xl"
          style={{
            background: '#ffffff',
            boxShadow: isDark ? '0 25px 60px -15px rgba(0,0,0,0.8)' : '0 25px 60px -15px rgba(0,0,0,0.3)'
          }}
        >
          <QRCodeSVG
            value={qrValue}
            size={280}
            level="H"
            bgColor="#ffffff"
            fgColor="#000000"
            includeMargin={true}
          />
        </div>

        {/* Refresh Button */}
        <button
          onClick={handleRefresh}
          className="absolute -bottom-4 -right-4 w-12 h-12 rounded-full flex items-center justify-center transition-all hover:scale-110"
          style={{ background: isDark ? '#4f46e5' : '#4338ca', boxShadow: '0 10px 30px rgba(79,70,229,0.4)' }}
          title="Refresh QR"
        >
          <RefreshCw size={20} className="text-white" />
        </button>
      </div>

      {/* URL Display */}
      <div className="mt-8 flex items-center gap-3 max-w-full">
        <code
          className="px-4 py-3 rounded-xl text-sm font-mono truncate max-w-[280px] md:max-w-[400px]"
          style={{
            background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
            color: accessMode === 'global' ? '#22c55e' : '#818cf8',
            border: `1px solid ${accessMode === 'global' ? 'rgba(34,197,94,0.3)' : 'rgba(99,102,241,0.3)'}`
          }}
        >
          {qrValue}
        </code>
        <button
          onClick={handleCopy}
          className="p-3 rounded-xl transition-all hover:scale-105 flex-shrink-0"
          style={{
            background: accessMode === 'global' ? '#22c55e' : '#4f46e5',
            boxShadow: accessMode === 'global' ? '0 8px 25px rgba(34,197,94,0.4)' : '0 8px 25px rgba(79,70,229,0.4)'
          }}
          title="Copy URL"
        >
          {copied ? <Check size={20} className="text-white" /> : <Copy size={20} className="text-white" />}
        </button>
      </div>

      {/* Mobile Scanner Link */}
      <div className="mt-4 p-3 rounded-xl text-center" 
        style={{ 
          background: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.15)',
          border: '1px solid rgba(99,102,241,0.3)'
        }}>
        <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
          📱 On mobile? Use the built-in scanner:
        </p>
        <code className="text-xs font-mono px-2 py-1 rounded"
          style={{ 
            background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)',
            color: '#818cf8'
          }}>
          {serverUrl}/scan
        </code>
      </div>

      {/* Instructions */}
      <p className="mt-4 text-sm text-center max-w-xs" style={{ color: 'var(--text-muted)' }}>
        {accessMode === 'global'
          ? 'Anyone in the world can scan this QR code to access your system'
          : 'Make sure your phone is on the same WiFi network as this computer'}
      </p>

      {/* Global Status */}
      {accessMode === 'global' && ngrokUrl && (
        <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400">
          <Zap size={14} className="animate-pulse" />
          ngrok active - no warning page
        </div>
      )}

    </div>
  );
}
