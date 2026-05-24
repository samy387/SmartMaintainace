import requests
import time
import sys

def test_system_health():
    base_url = "http://127.0.0.1:8000"
    print(f"--- Starting System Health Test ({time.strftime('%H:%M:%S')}) ---")
    
    # 1. Check Backend Connectivity
    try:
        print(f"Testing connectivity to {base_url}/api/health...")
        res = requests.get(f"{base_url}/api/health", timeout=5)
        if res.status_code == 200:
            data = res.json()
            print(f"✅ Backend is ONLINE (Version: {data.get('version')})")
            print(f"   Supabase: {'CONNECTED' if data.get('supabase_connected') else 'DISCONNECTED'}")
            print(f"   ML Models: {'LOADED' if data.get('ml_models_loaded') else 'NOT LOADED'}")
        else:
            print(f"❌ Backend returned error: {res.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ Backend is OFFLINE. Please start it using 'python main.py' or 'start.bat'")
        return
    except Exception as e:
        print(f"❌ Error during health check: {e}")

    # 2. Check Public URL construction
    try:
        res = requests.get(f"{base_url}/api/public-url", timeout=5)
        if res.status_code == 200:
            data = res.json()
            print(f"✅ Public URL detection: {data.get('frontend_url')}")
        else:
            print(f"❌ Public URL detection failed (Status: {res.status_code})")
    except:
        pass

    # 3. Static File Verification
    import os
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    required_files = [
        "main.py",
        "models.py",
        "requirements.txt",
        ".env"
    ]
    
    print("\n--- File Integrity Check ---")
    for f in required_files:
        path = os.path.join(backend_dir, f)
        if os.path.exists(path):
            size = os.path.getsize(path) / 1024
            print(f"✅ {f:18} Found ({size:.1f} KB)")
        else:
            print(f"❌ {f:18} MISSING!")

    print("\n--- Summary ---")
    print("System testing (Static + Health) completed.")
    print("If all checks are green, your system is ready for operation.")

if __name__ == "__main__":
    test_system_health()
