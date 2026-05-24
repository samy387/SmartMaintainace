# SmartMaint Build & Deploy Script
# This script automatically builds frontend and deploys to backend

$ErrorActionPreference = "Stop"

Write-Host ">> SmartMaint Build & Deploy Script" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Build Frontend
Write-Host "[1] Building Frontend..." -ForegroundColor Yellow
try {
    Set-Location -Path "$PSScriptRoot\frontend"
    
    # Check if node_modules exists
    if (-not (Test-Path "node_modules")) {
        Write-Host "   Installing dependencies..." -ForegroundColor Gray
        npm install
    }
    
    # Build
    Write-Host "   Running vite build..." -ForegroundColor Gray
    npx vite build
    
    Write-Host "   [OK] Frontend built successfully!" -ForegroundColor Green
} catch {
    Write-Host "   [ERROR] Frontend build failed: $_" -ForegroundColor Red
    exit 1
}

# Step 2: Copy to Backend
Write-Host ""
Write-Host "[2] Copying to Backend..." -ForegroundColor Yellow
try {
    $source = "$PSScriptRoot\frontend\dist"
    $dest = "$PSScriptRoot\backend\static"
    
    # Create static folder if not exists
    if (-not (Test-Path $dest)) {
        New-Item -ItemType Directory -Path $dest -Force
    }
    
    # Clear old files
    Write-Host "   Clearing old static files..." -ForegroundColor Gray
    Remove-Item -Path "$dest\*" -Recurse -Force -ErrorAction SilentlyContinue
    
    # Copy new files
    Write-Host "   Copying new files..." -ForegroundColor Gray
    Copy-Item -Path "$source\*" -Destination $dest -Recurse -Force
    
    Write-Host "   [OK] Files copied successfully!" -ForegroundColor Green
} catch {
    Write-Host "   [ERROR] Copy failed: $_" -ForegroundColor Red
    exit 1
}

# Step 3: Check Python Dependencies
Write-Host ""
Write-Host "[3] Checking Python Dependencies..." -ForegroundColor Yellow
try {
    Set-Location -Path "$PSScriptRoot\backend"
    
    # Check if .venv exists
    if (-not (Test-Path ".venv")) {
        Write-Host "   Creating virtual environment..." -ForegroundColor Gray
        python -m venv .venv
    }
    
    Write-Host "   [OK] Python environment ready!" -ForegroundColor Green
} catch {
    Write-Host "   [ERROR] Python setup failed: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host "[SUCCESS] Build & Deploy Complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor White
Write-Host "   1. cd backend" -ForegroundColor Gray
Write-Host "   2. python main.py" -ForegroundColor Gray
Write-Host ""
Write-Host "Or run with auto-restart:" -ForegroundColor White
Write-Host "   .venv\Scripts\python main.py" -ForegroundColor Gray
Write-Host ""

# Optional: Auto-start
$startServer = Read-Host "Start server now? (y/n)"
if ($startServer -eq 'y' -or $startServer -eq 'Y') {
    Write-Host ">> Starting server..." -ForegroundColor Green
    if (Test-Path ".venv\Scripts\python.exe") {
        . .venv\Scripts\python.exe main.py
    } else {
        python main.py
    }
}
