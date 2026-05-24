# 📱 SMARTMAINT Mobile Access Setup Guide

## ⚡ Quick Start (Local Network)

### For Windows:
1. **Find Your Machine IP:**
   ```cmd
   ipconfig
   ```
   Look for "IPv4 Address" under your active connection (e.g., `192.168.1.100`)

2. **Update `.env` file in `frontend/` folder:**
   ```
   VITE_API_URL=http://192.168.1.100:8000
   ```

3. **Start Backend (from `backend/` folder):**
   ```cmd
   python main.py
   # Backend runs on http://0.0.0.0:8000
   ```

4. **Start Frontend (from `frontend/` folder):**
   ```cmd
   npm run dev
   # Frontend runs on http://0.0.0.0:5176
   ```

5. **Access from Phone on Same WiFi:**
   - Open phone browser
   - Go to: `http://192.168.1.100:5176`
   - Or scan QR code from `/qphone` page

---

## 🔧 Configuration Options

### Option 1: Auto-Detection (Recommended for Local)
Leave `VITE_API_URL` empty in `.env`:
```
VITE_API_URL=
```
- Frontend will automatically use current hostname
- Works if both browser and phone access same IP

### Option 2: Manual IP Configuration
Set your machine IP explicitly:
```
VITE_API_URL=http://192.168.1.100:8000
```

### Option 3: Using Tunnel Service (For Remote Access)
For accessing from outside your network:

1. **Install ngrok or LocalTunnel:**
   ```cmd
   npm install -g localtunnel
   ```

2. **Create tunnel to backend (8000):**
   ```cmd
   lt --port 8000 --subdomain smartmaint-api
   ```

3. **Create tunnel to frontend (5176):**
   ```cmd
   lt --port 5176 --subdomain smartmaint-app
   ```

4. **Update `.env`:**
   ```
   VITE_API_URL=https://smartmaint-api.loca.lt
   VITE_PUBLIC_QR_URL=https://smartmaint-app.loca.lt
   ```

---

## 🔍 Troubleshooting

### Problem: "Connection Refused" when scanning QR code

**Solution 1: Check Backend is Running**
```cmd
# Test backend connection
curl http://YOUR_IP:8000/docs
# Should show FastAPI documentation
```

**Solution 2: Verify Correct IP**
```cmd
# On Windows
ipconfig
# On macOS/Linux
ifconfig
# Look for IPv4 Address (not 127.0.0.1)
```

**Solution 3: Check Firewall**
- Windows Firewall may block port 8000
- Allow Python and Node.js through firewall
- Or temporarily disable for testing

**Solution 4: Restart Both Services**
```cmd
# Kill existing processes
# Restart backend: python main.py
# Restart frontend: npm run dev
```

### Problem: Phone can't see QR code

**Manual Connection:**
1. Go to Settings/Network in SMARTMAINT
2. Enter your machine IP: `192.168.1.100`
3. Enter port: `5176`
4. Click "Connect"

### Problem: API returns 401/403 errors

This is authentication-related, not network-related:
- Make sure you're logged in
- Check user role has correct permissions
- Verify Supabase credentials in `.env`

---

## ✅ Verification Checklist

- [ ] Backend running: `http://YOUR_IP:8000/docs` opens
- [ ] Frontend running: `http://YOUR_IP:5176` opens
- [ ] Phone on same WiFi as machine
- [ ] `.env` file updated with correct IP
- [ ] Firewall allows ports 8000 and 5176
- [ ] Phone browser can reach: `http://YOUR_IP:5176`

---

## 📊 Common Network Scenarios

### Scenario 1: Desktop + Phone on Same Home WiFi
```
VITE_API_URL=http://192.168.1.100:8000
# Phone accesses: http://192.168.1.100:5176
```

### Scenario 2: Office Network with DHCP
```
# IP might change, use:
VITE_API_URL=
# or set static IP on your machine
```

### Scenario 3: VPN/Remote Access
```
VITE_API_URL=https://your-vpn-domain.com
VITE_PUBLIC_QR_URL=https://your-vpn-domain.com
```

---

## 🚀 Production Deployment

For production, use:
- Load balancer or reverse proxy
- Proper DNS domain
- SSL/TLS certificates
- Stable IP or domain name

Update `.env`:
```
VITE_API_URL=https://api.yourdomain.com
VITE_PUBLIC_QR_URL=https://app.yourdomain.com
```

---

## 📞 Still Having Issues?

1. Check backend logs for errors
2. Verify network connectivity: `ping 192.168.1.100`
3. Clear browser cache (Ctrl+Shift+Del)
4. Restart both frontend and backend services
5. Check that phone is on same network (not guest network)
