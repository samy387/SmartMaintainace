import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { useAppContext } from '../context/AppContext';
import { Camera, X, Scan, AlertCircle, Check } from 'lucide-react';

export default function QRScanner() {
  const { theme } = useAppContext();
  const isDark = theme === 'dark';
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState('');
  const [scannedUrl, setScannedUrl] = useState('');
  const [cameras, setCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCamera, setSelectedCamera] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    // Get available cameras
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          setCameras(devices);
          // Prefer back camera for mobile
          const backCamera = devices.find(d => 
            d.label.toLowerCase().includes('back') || 
            d.label.toLowerCase().includes('rear') ||
            d.label.toLowerCase().includes('environment')
          );
          setSelectedCamera(backCamera?.id || devices[0].id);
        } else {
          setError('No cameras found on this device');
        }
      })
      .catch((err) => {
        setError('Could not access cameras: ' + err.message);
      });

    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = async () => {
    if (!selectedCamera) {
      setError('Please select a camera first');
      return;
    }

    setError('');
    setIsScanning(true);

    try {
      scannerRef.current = new Html5Qrcode('qr-reader');
      
      await scannerRef.current.start(
        selectedCamera,
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          // QR Code successfully scanned
          handleSuccessfulScan(decodedText);
        },
        (errorMessage) => {
          // Scanning in progress, errors are normal when no QR is in view
          // Don't show these errors to user
        }
      );
    } catch (err: any) {
      setError('Failed to start scanner: ' + err.message);
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    scannerRef.current = null;
    setIsScanning(false);
  };

  const handleSuccessfulScan = (url: string) => {
    setScannedUrl(url);
    setShowSuccess(true);
    
    // Stop scanner
    stopScanner();

    // Navigate after a short delay to show success message
    setTimeout(() => {
      // Ensure URL is valid
      let targetUrl = url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        targetUrl = 'https://' + url;
      }
      
      // Navigate to the scanned URL - this bypasses localtunnel warning
      window.location.href = targetUrl;
    }, 1500);
  };

  const textPrimary = isDark ? '#e2e8f0' : '#1f2937';
  const textMuted = isDark ? '#64748b' : '#6b7280';
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.85)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4"
      style={{ background: 'var(--bg-primary)' }}
    >
      <div
        className="rounded-3xl p-6 md:p-8 flex flex-col items-center gap-6 max-w-md w-full"
        style={{ background: cardBg, border: `1px solid ${cardBorder}` }}
      >
        {/* Header */}
        <div className="text-center">
          <div className="text-5xl font-black mb-3">📷</div>
          <h1 className="text-2xl font-black mb-2" style={{ color: textPrimary }}>
            Scan QR Code
          </h1>
          <p style={{ color: textMuted, fontSize: '14px' }}>
            Scan to connect instantly - no manual entry needed
          </p>
        </div>

        {/* Camera Selection */}
        {cameras.length > 0 && !isScanning && !showSuccess && (
          <div className="w-full">
            <label style={{ color: textMuted, fontSize: '12px', fontWeight: 600 }}>
              Select Camera
            </label>
            <select
              value={selectedCamera}
              onChange={(e) => setSelectedCamera(e.target.value)}
              className="w-full mt-2 px-4 py-3 rounded-xl text-sm font-medium outline-none transition"
              style={{
                background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)',
                border: `2px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}`,
                color: textPrimary,
              }}
            >
              {cameras.map((camera) => (
                <option key={camera.id} value={camera.id}>
                  {camera.label || `Camera ${camera.id.slice(0, 8)}...`}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Scanner Container */}
        <div className="w-full relative">
          {isScanning ? (
            <div className="relative">
              {/* Scanner Viewfinder */}
              <div
                id="qr-reader"
                className="rounded-2xl overflow-hidden"
                style={{
                  width: '100%',
                  minHeight: '300px',
                  background: isDark ? '#000' : '#f8fafc',
                }}
              />
              
              {/* Scanning Overlay */}
              <div className="absolute inset-0 pointer-events-none">
                {/* Corner markers */}
                <div className="absolute top-4 left-4 w-8 h-8 border-l-4 border-t-4 border-indigo-500 rounded-tl-lg" />
                <div className="absolute top-4 right-4 w-8 h-8 border-r-4 border-t-4 border-indigo-500 rounded-tr-lg" />
                <div className="absolute bottom-4 left-4 w-8 h-8 border-l-4 border-b-4 border-indigo-500 rounded-bl-lg" />
                <div className="absolute bottom-4 right-4 w-8 h-8 border-r-4 border-b-4 border-indigo-500 rounded-br-lg" />
                
                {/* Scanning line animation */}
                <div 
                  className="absolute left-0 right-0 h-0.5 bg-indigo-500 shadow-lg"
                  style={{
                    top: '50%',
                    animation: 'scan 2s linear infinite',
                    boxShadow: '0 0 10px rgba(99, 102, 241, 0.8)',
                  }}
                />
              </div>

              {/* Stop Button */}
              <button
                onClick={stopScanner}
                className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-sm font-bold flex items-center gap-2 transition shadow-lg"
              >
                <X size={16} />
                Stop Scanning
              </button>
            </div>
          ) : showSuccess ? (
            /* Success State */
            <div
              className="rounded-2xl p-8 text-center"
              style={{
                background: isDark ? 'rgba(34,197,94,0.1)' : 'rgba(34,197,94,0.15)',
                border: '2px solid rgba(34,197,94,0.3)',
              }}
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500 flex items-center justify-center mx-auto mb-4">
                <Check size={32} className="text-white" />
              </div>
              <h3 className="text-lg font-bold text-emerald-400 mb-2">
                QR Code Scanned!
              </h3>
              <p style={{ color: textMuted, fontSize: '12px' }}>
                Connecting to system...
              </p>
              <code
                className="block mt-3 px-3 py-2 rounded-lg text-xs font-mono truncate"
                style={{
                  background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)',
                  color: '#22c55e',
                }}
              >
                {scannedUrl}
              </code>
            </div>
          ) : (
            /* Start Scanning State */
            <div
              className="rounded-2xl p-8 text-center cursor-pointer transition hover:scale-105"
              onClick={startScanner}
              style={{
                background: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.15)',
                border: '2px dashed rgba(99,102,241,0.5)',
              }}
            >
              <Scan size={64} className="mx-auto mb-4 text-indigo-500" />
              <h3 className="text-lg font-bold mb-2" style={{ color: textPrimary }}>
                Tap to Start Scanning
              </h3>
              <p style={{ color: textMuted, fontSize: '12px' }}>
                Point camera at the QR code on the main screen
              </p>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div
            className="w-full rounded-xl p-4 flex items-center gap-3"
            style={{
              background: isDark ? 'rgba(239,68,68,0.1)' : 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)',
            }}
          >
            <AlertCircle size={20} className="text-red-400 flex-shrink-0" />
            <p style={{ color: '#ef4444', fontSize: '12px' }}>{error}</p>
          </div>
        )}

        {/* Instructions */}
        <div
          className="w-full rounded-xl p-4 text-xs space-y-2"
          style={{
            background: isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.05)',
            border: `1px solid rgba(99,102,241,0.3)`,
          }}
        >
          <p style={{ color: textMuted, fontWeight: 600 }}>💡 How it works:</p>
          <p style={{ color: textMuted }}>1. Open the QR code on the main computer screen</p>
          <p style={{ color: textMuted }}>2. Point your phone camera at the QR code</p>
          <p style={{ color: textMuted }}>3. The system will open automatically</p>
        </div>

        {/* Alternative Option */}
        <a
          href="/ip-setup"
          style={{
            color: 'rgba(139,92,246,0.8)',
            fontSize: '12px',
            textDecoration: 'none',
            fontWeight: 500,
          }}
          className="hover:underline"
        >
          ← Or enter IP address manually
        </a>
      </div>

      {/* CSS Animation for scanning line */}
      <style>{`
        @keyframes scan {
          0% { top: 20%; opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { top: 80%; opacity: 0; }
        }
      `}</style>
    </div>
  );
}
