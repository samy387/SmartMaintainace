@echo off
echo ==========================================
echo  SmartMaint AI - Starting All Services
echo ==========================================
echo.

echo [1/3] Starting Backend (port 8000)...
start "Backend" cmd /k "cd /d %~dp0backend && python main.py"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Frontend (port 5176)...
start "Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak >nul

echo.
echo ==========================================
echo  All services started!
echo ==========================================
echo  Backend:  http://localhost:8000
echo  Frontend: http://localhost:5176
echo.
echo  Press any key to STOP all services...
echo ==========================================
pause >nul

taskkill /FI "WINDOWTITLE eq Backend*" /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq Frontend*" /F >nul 2>&1

echo.
echo Services stopped.
timeout /t 2 >nul
