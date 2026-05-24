import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
  base: './', // Use relative paths for assets
  build: {
    outDir: '../backend/static',
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  server: {
    host: '0.0.0.0', // Allow external connections
    port: 5176, // Fixed port
    strictPort: true, // Don't auto-increment port
    cors: true, // Enable CORS
    allowedHosts: ['.ngrok-free.dev', '.ngrok.io', '.loca.lt'], // Allow tunnel hosts
    // ngrok → Vite only: same-origin /api must reach FastAPI (8000) or role/data stay broken
    proxy: {
      '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/docs': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/openapi.json': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/process_data': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/get_predictions': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/get_reports': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/get_all_reports': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/delete_report': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
