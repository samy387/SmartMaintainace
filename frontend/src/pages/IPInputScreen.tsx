import { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';

export default function IPInputScreen() {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';
  const [ip, setIp] = useState('');
  const [port, setPort] = useState('5176');
  const [error, setError] = useState('');
  const [detectedIp, setDetectedIp] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch IP from backend
    const fetchIP = async () => {
      try {
        const response = await fetch('http://127.0.0.1:8000/api/public-url');
        const data = await response.json();
        if (data.local_ip) {
          setDetectedIp(data.local_ip);
          setIp(data.local_ip);
        }
      } catch (error) {
        console.error('Could not fetch IP:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchIP();
  }, []);

  const validateIP = (ipStr: string): boolean => {
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(ipStr)) return false;
    const parts = ipStr.split('.');
    return parts.every(part => parseInt(part) >= 0 && parseInt(part) <= 255);
  };

  const handleConnect = () => {
    if (!ip.trim()) {
      setError('Please enter an IP address');
      return;
    }
    if (!validateIP(ip)) {
      setError('Invalid IP address format (e.g., 192.168.1.100)');
      return;
    }
    if (!port || parseInt(port) < 1 || parseInt(port) > 65535) {
      setError('Invalid port number (1-65535)');
      return;
    }
    
    setError('');
    const url = `http://${ip}:${port}`;
    window.location.href = url;
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleConnect();
    }
  };

  const textPrimary = isDark ? '#e2e8f0' : '#1f2937';
  const textMuted = isDark ? '#64748b' : '#6b7280';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const inputBg = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)';
  const inputBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)';
  const successBg = isDark ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.05)';
  const successBorder = isDark ? 'rgba(34,197,94,0.3)' : 'rgba(34,197,94,0.2)';

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div
        className="rounded-3xl p-8 md:p-12 flex flex-col items-center gap-6 max-w-sm w-full"
        style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
      >
        <div className="text-center">
          <div className="text-5xl font-black mb-3" style={{ color: 'rgba(139,92,246,0.8)' }}>
            🏠
          </div>
          <h1 className="text-3xl font-black mb-2" style={{ color: textPrimary }}>
            Local Network
          </h1>
          <p style={{ color: textMuted, fontSize: '14px' }}>
            Connect using your computer's local network IP
          </p>
        </div>

        {/* Auto-Detected IP Section */}
        {detectedIp && (
          <div
            className="w-full rounded-2xl p-4 border"
            style={{
              background: successBg,
              border: `2px solid ${successBorder}`,
            }}
          >
            <p style={{ color: textMuted, fontSize: '11px', fontWeight: 600, marginBottom: '8px' }}>
              ✅ Auto-Detected IP
            </p>
            <p
              style={{
                color: 'rgb(34,197,94)',
                fontSize: '14px',
                fontWeight: 700,
                fontFamily: 'monospace',
              }}
            >
              {detectedIp}
            </p>
          </div>
        )}

        <div className="w-full space-y-4">
          <div>
            <label style={{ color: textMuted, fontSize: '12px', fontWeight: 600 }}>IP Address</label>
            <input
              type="text"
              placeholder={detectedIp || "192.168.1.100"}
              value={ip}
              onChange={(e) => {
                setIp(e.target.value);
                setError('');
              }}
              onKeyPress={handleKeyPress}
              className="w-full mt-2 px-4 py-3 rounded-xl text-sm font-medium outline-none transition"
              style={{
                background: inputBg,
                border: `2px solid ${error ? '#ef4444' : inputBorder}`,
                color: textPrimary,
              }}
            />
            {error && (
              <p style={{ color: '#ef4444', fontSize: '12px', marginTop: '6px' }}>
                ⚠️ {error}
              </p>
            )}
          </div>

          <div>
            <label style={{ color: textMuted, fontSize: '12px', fontWeight: 600 }}>Port</label>
            <input
              type="number"
              placeholder="5176"
              value={port}
              onChange={(e) => {
                setPort(e.target.value);
                setError('');
              }}
              onKeyPress={handleKeyPress}
              className="w-full mt-2 px-4 py-3 rounded-xl text-sm font-medium outline-none transition"
              style={{
                background: inputBg,
                border: `2px solid ${inputBorder}`,
                color: textPrimary,
              }}
            />
          </div>
        </div>

        <button
          onClick={handleConnect}
          disabled={loading}
          className="w-full py-3 rounded-xl text-white font-bold text-lg transition hover:shadow-lg disabled:opacity-50"
          style={{
            background: loading 
              ? 'rgba(139,92,246,0.5)' 
              : 'linear-gradient(135deg, rgba(139,92,246,0.9) 0%, rgba(168,85,247,0.9) 100%)',
          }}
        >
          {loading ? '⏳ Detecting...' : '🚀 Connect to System'}
        </button>

        <div
          className="w-full rounded-xl p-4 text-xs space-y-2"
          style={{
            background: isDark ? 'rgba(139,92,246,0.1)' : 'rgba(139,92,246,0.05)',
            border: `1px solid rgba(139,92,246,0.3)`,
          }}
        >
          <p style={{ color: textMuted, fontWeight: 600 }}>💡 How it works:</p>
          <p style={{ color: textMuted }}>Your IP is automatically detected from the server above</p>
          <p style={{ color: textMuted }}>Both devices must be on the same WiFi network</p>
        </div>

        {/* Scanner Option */}
        <a
          href="/scan"
          style={{
            color: 'rgba(99,102,241,0.9)',
            fontSize: '13px',
            textDecoration: 'none',
            fontWeight: 600,
          }}
          className="hover:underline flex items-center gap-2"
        >
          📷 Or use QR Scanner (no manual entry)
        </a>

        <a
          href="/qphone"
          style={{
            color: 'rgba(139,92,246,0.8)',
            fontSize: '12px',
            textDecoration: 'none',
            fontWeight: 500,
          }}
          className="hover:underline"
        >
          ← Back to QR Code
        </a>
      </div>
    </div>
  );
}
