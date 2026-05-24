#!/usr/bin/env python3
"""Start both backend and frontend together"""
import subprocess
import sys
import os
import time
import signal

# Change to script directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# Colors for output
GREEN = '\033[92m'
BLUE = '\033[94m'
YELLOW = '\033[93m'
RED = '\033[91m'
RESET = '\033[0m'

print(f"{GREEN}=== SmartMaint AI - Starting Backend + Frontend ==={RESET}\n")

# Start backend
print(f"{BLUE}[1/2] Starting Backend (port 8000)...{RESET}")
backend = subprocess.Popen(
    [sys.executable, "main.py"],
    cwd="backend",
    creationflags=subprocess.CREATE_NEW_CONSOLE
)

# Wait a bit for backend to start
time.sleep(3)

# Start frontend  
print(f"{BLUE}[2/2] Starting Frontend (port 5176)...{RESET}")
frontend = subprocess.Popen(
    ["npm", "run", "dev"],
    cwd="frontend",
    creationflags=subprocess.CREATE_NEW_CONSOLE,
    shell=True
)

print(f"\n{GREEN} Both services started!{RESET}")
print(f"{YELLOW}Backend:{RESET} http://localhost:8000")
print(f"{YELLOW}Frontend:{RESET} http://localhost:5176")
print(f"\n{BLUE}Press Ctrl+C to stop both services{RESET}\n")

try:
    # Keep script running
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    print(f"\n{RED}Stopping services...{RESET}")
    backend.terminate()
    frontend.terminate()
    print(f"{GREEN} Stopped{RESET}")
