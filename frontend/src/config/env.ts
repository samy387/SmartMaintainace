/** Central API base — override with VITE_API_URL in `.env` */
export const API_BASE = import.meta.env.VITE_API_URL || (() => {
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  const port = '8000';
  
  // If empty VITE_API_URL, construct based on current hostname
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${protocol}//127.0.0.1:8000`;
  }
  
  // For ngrok domains - use same URL (ngrok handles the forwarding)
  if (hostname.includes('ngrok-free.dev') || hostname.includes('ngrok.io')) {
    // Ngrok URL already forwards to backend, use same origin
    return `${protocol}//${hostname}`;
  }
  
  // For IP addresses or other domains, use them with port 8000
  return `${protocol}//${hostname}:${port}`;
})();

/** Supabase public client values — set in `.env` (never commit real keys). */
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://jvmqwlfoiuserzkaoxxl.supabase.co';

export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp2bXF3bGZvaXVzZXJ6a2FveHhsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNDI4NjUsImV4cCI6MjA4MDgxODg2NX0.E2DdTFLMydZSXez4mRP6bD5oXnol2LmoQwZIF40cfVg';


