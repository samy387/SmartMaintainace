# 🔧 SMARTMAINT Connection Issues - FIXED

## Summary of Issues Found and Fixed

### 1. **Hardcoded Localhost URLs** ❌ → ✅
**Problem:** Frontend had hardcoded `http://127.0.0.1:8000` in multiple places
- Dashboard.tsx
- AlertScreen.tsx
- DeviceListScreen.tsx
- MachineDetails.tsx
- MaintenanceReportScreen.tsx
- SensorDataScreen.tsx
- PredictionScreen.tsx
- UploadData.tsx
- IPInputScreen.tsx
- Layout.tsx

**Fix:** Replaced all hardcoded URLs with `API_BASE` from centralized config

### 2. **Missing Environment Configuration** ❌ → ✅
**Problem:** `.env` file was empty, no way to specify API endpoint

**Fix:** Created comprehensive `.env` configuration with:
- `VITE_API_URL` - API endpoint (auto-detects or manual)
- `VITE_SUPABASE_URL` - Supabase configuration
- `VITE_SUPABASE_ANON_KEY` - Authentication key
- `VITE_PUBLIC_QR_URL` - Optional tunnel URL

### 3. **Smart API_BASE Configuration** ✨
**New Feature:** `API_BASE` now intelligently detects hostname:
```javascript
// If VITE_API_URL is set, use it
// If not, auto-detect based on current hostname:
// - localhost → http://127.0.0.1:8000
// - IP address → http://192.168.1.100:8000
// - Domain → http://yourdomain.com:8000
```

### 4. **Backend Already Configured** ✅
**Good News:** Backend was already set up correctly:
- Listening on `0.0.0.0:8000` (all interfaces)
- CORS enabled for all origins
- Ready for network access

### 5. **Frontend Already Configured** ✅
**Good News:** Frontend Vite config was correct:
- Listening on `0.0.0.0:5176` (all interfaces)
- CORS enabled
- Accepts external connections

---

## ✅ How to Access from Phone Now

### Step 1: Find Your Machine IP
```cmd
# Windows:
ipconfig

# macOS/Linux:
ifconfig
```
Look for IPv4 Address (e.g., `192.168.1.100`)

### Step 2: Configure Frontend `.env`
Edit `frontend/.env`:
```
VITE_API_URL=http://192.168.1.100:8000
```

### Step 3: Start Services
```cmd
# Terminal 1 - Backend (from backend/ folder)
python main.py
# Should print: "Uvicorn running on http://0.0.0.0:8000"

# Terminal 2 - Frontend (from frontend/ folder)  
npm run dev
# Should print: "  ➜  http://0.0.0.0:5176"
```

### Step 4: Access from Phone
1. **Method 1 - QR Code:**
   - Open browser on desktop: `http://192.168.1.100:5176`
   - Navigate to `/qphone`
   - Scan QR code with phone camera

2. **Method 2 - Manual URL:**
   - Open phone browser
   - Go to: `http://192.168.1.100:5176`
   - Log in with your credentials

---

## 🔍 Verification Checklist

After making changes, verify:

- [ ] **Backend Running:**
  ```cmd
  curl http://192.168.1.100:8000/docs
  # Should show FastAPI Swagger UI
  ```

- [ ] **Frontend Running:**
  ```cmd
  # Open browser to:
  http://192.168.1.100:5176
  # Should load SMARTMAINT interface
  ```

- [ ] **Phone Connection:**
  ```
  Phone on same WiFi as machine
  Open: http://192.168.1.100:5176
  Should load without "Connection refused"
  ```

- [ ] **API Connectivity:**
  ```cmd
  curl http://192.168.1.100:8000/api/machines
  # Should return data (or auth error, not connection error)
  ```

---

## 📁 Files Changed

### Frontend
- `src/config/env.ts` - Enhanced with smart hostname detection
- `src/Dashboard.tsx` - Uses API_BASE now
- `src/pages/AlertScreen.tsx` - Uses API_BASE
- `src/pages/DeviceListScreen.tsx` - Uses API_BASE
- `src/pages/MachineDetails.tsx` - Uses API_BASE
- `src/pages/MaintenanceReportScreen.tsx` - Uses API_BASE
- `src/pages/SensorDataScreen.tsx` - Uses API_BASE
- `src/pages/PredictionScreen.tsx` - Uses API_BASE
- `src/pages/UploadData.tsx` - Uses API_BASE
- `src/pages/IPInputScreen.tsx` - Uses API_BASE
- `src/components/Layout.tsx` - Uses API_BASE
- `.env` - Configured with proper structure
- `.env.example` - Added for reference

### Backend
- No changes needed (already correct)
- `.env.example` - Added for reference

### Documentation
- `MOBILE_SETUP_GUIDE.md` - Comprehensive setup instructions
- `CONNECTION_FIXES.md` - This file

---

## 🚀 Advanced Setup Options

### Option 1: Using Environment Variables
Instead of editing `.env`, set on command line:
```cmd
# Windows
set VITE_API_URL=http://192.168.1.100:8000
npm run dev

# macOS/Linux
export VITE_API_URL=http://192.168.1.100:8000
npm run dev
```

### Option 2: Using Tunnel (ngrok/LocalTunnel)
For remote access outside your network:
```cmd
npm install -g localtunnel

# Terminal 1 - Backend tunnel
lt --port 8000 --subdomain smartmaint-api

# Terminal 2 - Frontend tunnel
lt --port 5176 --subdomain smartmaint-app

# Then update .env:
VITE_API_URL=https://smartmaint-api.loca.lt
VITE_PUBLIC_QR_URL=https://smartmaint-app.loca.lt
```

### Option 3: Docker Deployment
For production-ready setup:
```dockerfile
# Backend runs on 0.0.0.0:8000
# Frontend runs on 0.0.0.0:5176
```

---

## ⚠️ Common Issues & Solutions

### Issue: "Connection Refused" on Phone
**Cause:** Wrong IP or port in `.env`  
**Solution:**
1. Verify IP with `ipconfig`
2. Check `.env` has correct IP and port
3. Ensure backend is running
4. Check firewall allows ports 8000 and 5176

### Issue: QR Code Not Working
**Cause:** `VITE_PUBLIC_QR_URL` not set  
**Solution:**
1. Leave it empty (uses current page URL)
2. Or set to explicit URL: `http://192.168.1.100:5176`

### Issue: API Returns 401/403
**Cause:** Authentication issue, not network  
**Solution:**
1. Verify user is logged in
2. Check Supabase credentials
3. Not related to connection fixes

### Issue: CORS Errors
**Cause:** Already fixed in both backend and frontend
**Solution:** Already handled - both services configured correctly

---

## 📊 Network Topology

```
Phone (192.168.x.y on same WiFi)
    |
    | http://192.168.1.100:5176
    |
Frontend (Vite 0.0.0.0:5176)
    |
    | http://192.168.1.100:8000
    |
Backend (FastAPI 0.0.0.0:8000)
    |
    Supabase (Cloud)
```

---

## ✨ Summary

All connection issues have been fixed by:
1. ✅ Replacing hardcoded localhost URLs
2. ✅ Creating centralized API_BASE configuration
3. ✅ Adding smart hostname detection
4. ✅ Configuring proper environment variables
5. ✅ Documenting setup process

**The application is now ready for network access from phones!**
