from fastapi import FastAPI, UploadFile, File, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from contextlib import asynccontextmanager
from pydantic import BaseModel
from supabase import create_client, Client
from dotenv import load_dotenv
import os
import sys

# Suppress TensorFlow logging and oneDNN messages
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

import glob
import urllib.request
from io import BytesIO
try:
    import pandas as pd
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas
except ImportError:
    pd = None
    letter = None
    canvas = None
import time
from typing import Optional, List
from blockchain import sentinel_ledger
from notifications import notification_service
from learning import learning_system

load_dotenv()

# Models functions - will be set to None if import fails
add_target_column = None
train_model = None
diagnose_machine = None
calculate_rul = None

# Try to import models, but don't block startup if it fails
try:
    import sys
    import threading
    import time
    
    # Windows-compatible timeout using threading
    model_import_result = {"success": False, "error": None, "completed": False}
    
    def import_models_with_timeout():
        try:
            global add_target_column, train_model, diagnose_machine, calculate_rul
            from models import add_target_column, train_model, diagnose_machine, calculate_rul
            model_import_result["success"] = True
        except Exception as e:
            model_import_result["error"] = str(e)
        finally:
            model_import_result["completed"] = True
    
    # Start import in separate thread with timeout
    import_thread = threading.Thread(target=import_models_with_timeout)
    import_thread.daemon = True
    import_thread.start()
    import_thread.join(timeout=10)  # 10 second timeout
    
    if not model_import_result["completed"]:
        print("[WARN] Model import timed out after 10s. Server will run without ML features.")
    elif model_import_result["success"]:
        print("[INFO] ML models imported successfully")
    else:
        print(f"[WARN] Models not available: {model_import_result['error']}. Server will run without ML features.")
        
except Exception as e:
    print(f"[WARN] Model import system failed: {e}. Server will run without ML features.")

# Auto-download SentinelAI dataset and AI models on first startup
GITHUB_BASE = "https://raw.githubusercontent.com/samy387/SentinelAI-Predictive-Maintenance/master"
FILES_TO_DOWNLOAD = {
    "sensor_maintenance_data.csv": f"{GITHUB_BASE}/sensor_maintenance_data.csv",
    "sentinel_model_aa313ef6e0.keras": f"{GITHUB_BASE}/sentinel_model_aa313ef6e0.keras",
    "sentinel_scalers_aa313ef6e0.pkl": f"{GITHUB_BASE}/sentinel_scalers_aa313ef6e0.pkl"
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Download SentinelAI dataset and Deep Learning models on startup if missing."""
    for filename, url in FILES_TO_DOWNLOAD.items():
        local_path = os.path.join(os.path.dirname(__file__), filename)
        if not os.path.exists(local_path):
            try:
                print(f"[INFO] Downloading {filename}...")
                urllib.request.urlretrieve(url, local_path)
                print(f"[INFO] Successfully saved {filename}")
            except Exception as e:
                print(f"[WARN] Could not auto-download {filename}: {e}")
        else:
            print(f"[INFO] {filename} already present.")
    yield

# File storage configuration
UPLOADS_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)
# Auth Dependencies & RBAC
def _admin_emails() -> set[str]:
    """Comma-separated ADMIN_EMAILS env; default includes project admins."""
    raw = os.environ.get(
        "ADMIN_EMAILS",
        "abdallahelsaiyd93@gmail.com,samyalramady387@gmail.com",
    )
    return {p.strip().lower() for p in raw.split(",") if p.strip()}

async def get_current_user_role(authorization: str = Header(None)):
    """Validate JWT token and return user info with role."""
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")
    
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization format. Use 'Bearer <token>'")
    
    token = authorization.split(" ")[1]
    if not token or token == "":
        raise HTTPException(status_code=401, detail="Empty token provided")
    
    try:
        # Validate token with Supabase Auth
        user_res = supabase.auth.get_user(token)
        
        if not user_res or not user_res.user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        
        user_id = user_res.user.id
        email = user_res.user.email
        
        if not user_id:
            raise HTTPException(status_code=401, detail="Could not extract user ID from token")
        
        email_lower = (email or "").strip().lower()

        # Check if user is in admin list
        if email_lower in _admin_emails():
            return {"user_id": user_id, "email": email, "role": "Admin"}
        
        # Get role from profiles table
        try:
            role_res = supabase.table('profiles').select('role').eq('id', user_id).execute()
            if role_res.data and len(role_res.data) > 0:
                user_role = role_res.data[0].get('role', 'Operator')
                return {"user_id": user_id, "email": email, "role": user_role}
        except Exception as role_error:
            # Silent fallback for cleaner output
            pass
        
        # Default role if profile not found
        return {"user_id": user_id, "email": email, "role": "Operator"}
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        if "JWT" in error_msg or "token" in error_msg.lower():
            raise HTTPException(status_code=401, detail="Token expired or invalid. Please login again.")
        raise HTTPException(status_code=401, detail=f"Authentication failed: {error_msg}")

app = FastAPI(title="Industrial AI Backend - SentinelAI Predictive Maintenance", lifespan=lifespan)
print("\n" + "="*50)
print("       RUNBACKEND: SERVER STARTING...")
print("="*50 + "\n")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# Health check endpoint (public, no auth required)
@app.get("/api/file-stats")
async def get_file_stats(user_info: dict = Depends(get_current_user_role)):
    """Get count of stored files and folder size"""
    try:
        # Get all files in uploads directory
        files = glob.glob(os.path.join(UPLOADS_DIR, "*"))
        file_count = len(files)
        
        # Calculate total size
        total_size = 0
        file_list = []
        for f in files:
            if os.path.isfile(f):
                size = os.path.getsize(f)
                total_size += size
                file_list.append({
                    "name": os.path.basename(f),
                    "size": size,
                    "modified": os.path.getmtime(f)
                })
        
        # Sort by modification time (newest first)
        file_list.sort(key=lambda x: x["modified"], reverse=True)
        
        return {
            "count": file_count,
            "total_size_bytes": total_size,
            "total_size_mb": round(total_size / (1024 * 1024), 2),
            "folder_path": UPLOADS_DIR,
            "files": file_list[:10]  # Last 10 files
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading files: {str(e)}")

@app.get("/api/health")
async def health_check():
    """Public health check endpoint for diagnostics."""
    return {
        "status": "healthy",
        "timestamp": time.strftime("%Y-%m-%d %H:%M:%S"),
        "supabase_connected": supabase is not None,
        "ml_models_loaded": add_target_column is not None,
        "version": "2.1.0"
    }

# Auth test endpoint
@app.get("/api/auth-test")
async def auth_test(authorization: str = Header(None)):
    """Test authentication - returns detailed info about token validation."""
    if not authorization:
        return {
            "authenticated": False,
            "error": "No authorization header provided",
            "help": "Add header: Authorization: Bearer <your_jwt_token>"
        }
    
    if not authorization.startswith("Bearer "):
        return {
            "authenticated": False,
            "error": "Invalid authorization format",
            "received": authorization[:50] + "..." if len(authorization) > 50 else authorization,
            "help": "Format should be: Bearer <token>"
        }
    
    token = authorization.split(" ")[1]
    if not token:
        return {
            "authenticated": False,
            "error": "Empty token",
            "help": "Token is missing after 'Bearer '"
        }
    
    try:
        if not supabase:
            return {
                "authenticated": False,
                "error": "Supabase not connected",
                "token_preview": token[:20] + "..."
            }
        
        user_res = supabase.auth.get_user(token)
        if not user_res or not user_res.user:
            return {
                "authenticated": False,
                "error": "Token validation returned no user",
                "token_preview": token[:20] + "..."
            }
        
        return {
            "authenticated": True,
            "user_id": user_res.user.id,
            "email": user_res.user.email,
            "token_preview": token[:20] + "...",
            "message": "Token is valid!"
        }
    except Exception as e:
        return {
            "authenticated": False,
            "error": str(e),
            "token_preview": token[:20] + "..." if token else "none",
            "error_type": type(e).__name__
        }

# Static files directory
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
ASSETS_DIR = os.path.join(STATIC_DIR, "assets")

supabase_url = os.getenv("SUPABASE_URL", "").strip()
supabase_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

if not supabase_url or not supabase_role_key:
    # Fallback to hardcoded for dev if .env fails
    print("[WARN] Env missing, using fallback check...")

try:
    supabase: Client = create_client(supabase_url, supabase_role_key)
    print(f"[INFO] Supabase connected to {supabase_url}")
except Exception as e:
    print(f"[ERROR] Failed to create Supabase client: {e}")
    supabase = None

class SignupRequest(BaseModel):
    email: str
    password: str
    role: str
    full_name: str = ""
    phone_number: str = ""


# Signup logic follows...

@app.post("/api/signup")
async def signup(req: SignupRequest):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    
    # 1. Enforce roles: only listed admin emails become Admin; others cannot pick Admin in UI bypass.
    email_lower = req.email.strip().lower()
    if email_lower in _admin_emails():
        final_role = "Admin"
    elif req.role == "Admin":
        final_role = "Operator"
    else:
        final_role = req.role
    
    try:
        # 2. Create user via Supabase Admin API (service_role required)
        new_user = supabase.auth.admin.create_user({
            "email": req.email,
            "password": req.password,
            "email_confirm": True
        })
        user_id = new_user.user.id
        
    except Exception as e:
        err = str(e)
        if "already registered" in err or "already been registered" in err or "User already exists" in err:
            raise HTTPException(status_code=400, detail="An account with this email already exists. Please log in.")
        raise HTTPException(status_code=400, detail=f"Account creation failed: {err}")

    try:
        # 3. Upsert profile — safe even if a DB trigger already created it
        profile_data = {
            "id": user_id,
            "email": req.email,
            "role": final_role,
            "full_name": req.full_name,
            "phone_number": req.phone_number
        }
        supabase.table('profiles').upsert(profile_data, on_conflict="id").execute()
        
        return {"message": "User created successfully", "role": final_role, "user_id": user_id}
    except Exception as e:
        # User auth account was created but profile failed — still return success
        # so the user can log in; profile can be fixed later
        print(f"[WARN] Profile upsert failed for {user_id}: {e}")
        return {"message": "User created (profile update failed — check DB)", "role": final_role, "user_id": user_id}

@app.post("/process_data")
async def process_data(file: UploadFile = File(...), user_info: dict = Depends(get_current_user_role)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    
    user_id = user_info['user_id']
    role = user_info['role']
    email = user_info.get('email', '')
    
    # CRITICAL: Ensure profile exists for FK constraints in reports table
    try:
        supabase.table('profiles').upsert({
            "id": user_id,
            "email": email,
            "role": role
        }, on_conflict="id").execute()
    except Exception as e:
        print(f"[WARN] Safe profile check failed: {e}")
    
    # Broaden allowed processing roles to ensure all testers can upload data
    allowed_roles = ["Admin", "Maintenance", "Data Analyst", "Supervisor", "Operator"]
    if role not in allowed_roles:
        raise HTTPException(status_code=403, detail=f"Role '{role}' not authorized to process data")

    system_id = "sample_machine"
    summary = "Error in processing"
    metrics = {}
    latest_health = 0.0
    issues = []
    pdf_url = ""
    
    try:
        if not (file.filename and file.filename.endswith('.csv')):
            raise HTTPException(status_code=400, detail="A valid CSV file must be uploaded. Demo data is disabled.")
            
        content = await file.read()
        
        # Save file locally to uploads folder (Securely)
        import re
        safe_filename = re.sub(r'[^a-zA-Z0-9._-]', '_', file.filename or 'upload.csv')
        local_filename = f"{int(time.time())}_{safe_filename}"
        local_path = os.path.join(UPLOADS_DIR, local_filename)
        try:
            # Ensure path is still within UPLOADS_DIR
            if not os.path.abspath(local_path).startswith(os.path.abspath(UPLOADS_DIR)):
                raise ValueError("Dangerous filename detected")
                
            with open(local_path, 'wb') as f:
                f.write(content)
            print(f"[INFO] File saved locally: {local_path}")
        except Exception as e:
            print(f"[WARN] Could not save file locally: {e}")
        
        df = pd.read_csv(BytesIO(content))
        system_id = file.filename

        df = add_target_column(df)
        df, metrics, model = train_model(df)
        
        # Calculate RUL
        rul_estimation = calculate_rul(df)
        
        latest_point = df.iloc[-1]
        issues = diagnose_machine(latest_point)
        
        # Inject RUL into diagnostics so it displays in frontend globally
        if rul_estimation != -1:
             issues.append({
                 "component": "System RUL Projection",
                 "severity": "CRITICAL" if rul_estimation < 24 else ("WARNING" if rul_estimation < 100 else "INFO"),
                 "problem": f"Remaining Useful Life estimated at {int(rul_estimation)} hours before critical failure threshold.",
                 "solutions": ["Monitor system closely.", "Schedule preemptive maintenance before timeframe expires."] if rul_estimation < 100 else ["No immediate action required."]
             })

        good_count     = int(len(df[df['health_status'] == 'Good']))
        warning_count  = int(len(df[df['health_status'] == 'Warning']))
        critical_count = int(len(df[df['health_status'] == 'Critical']))
        avg_health     = float(df['system_health'].mean())
        model_name     = metrics.get('Model', 'SentinelAI')
        summary = (f"[{model_name}] Processed {len(df)} records for '{system_id}'. "
                   f"Avg Health: {avg_health:.1f}% | "
                   f"Good: {good_count} | Warning: {warning_count} | Critical: {critical_count}.")

        # Detailed PDF Gen
        pdf_url = ""
        try:
            buffer = BytesIO()
            p = canvas.Canvas(buffer, pagesize=letter)
            p.drawString(100, 750, f"Detailed Health Report for {system_id}")
            p.drawString(100, 730, f"Latest Health: {latest_point['system_health']:.2f}% ({latest_point['health_status']})")
            
            y = 700
            for issue in issues:
                if y < 100:  # Page break management
                    p.showPage()
                    y = 750
                p.setFont("Helvetica-Bold", 12)
                p.drawString(100, y, f"Component: {issue['component']} [{issue['severity']}]")
                y -= 15
                p.setFont("Helvetica", 10)
                p.drawString(100, y, f"Issue: {issue['problem']}")
                y -= 15
                p.drawString(100, y, "Actionable Solutions:")
                y -= 15
                for sol in issue['solutions']:
                    p.drawString(120, y, f"• {sol}")
                    y -= 12
                y -= 15
            
            p.save()
            buffer.seek(0)
            pdf_bytes = buffer.getvalue()

            bucket = supabase.storage.from_('reports')
            file_name = f"{system_id.replace('.', '_')}_detailed_{int(time.time())}.pdf"
            bucket.upload(file_name, pdf_bytes, {'content-type': 'application/pdf'})
            pdf_url = bucket.get_public_url(file_name)
        except Exception as e:
            print(f"[WARN] PDF Generation/Upload failed: {e}")
            pdf_url = "" # Fallback

        # Extract all available features for the frontend
        # Get all numeric columns dynamically
        numeric_cols = df.select_dtypes(include=['number']).columns.tolist()
        
        feature_mapping = {
            'system_health': 'health_score',
            'health_status': 'status',
            'Temperature (°C)': 'temperature',
            'Vibration (m/s²)': 'vibration',
            'Voltage (V)': 'voltage',
            'Current (A)': 'current',
            'Power (W)': 'power',
            'Humidity (%)': 'humidity',
            'pCut::Motor_Torque': 'motor_torque',
            'pCut::CTRL_Position_controller::Lag_error': 'lag_error',
            'pSpintor::VAX_speed': 'spindle_speed'
        }
        
        available_cols = list(set(numeric_cols + ['timestamp', 'anomaly_score']))
        # Ensure core columns
        for col in ['system_health', 'health_status']:
            if col in df.columns and col not in available_cols:
                available_cols.append(col)

        pred_df = df[available_cols].copy()
        
        # Rename logic securely
        rename_dict = {}
        for col in available_cols:
            if col in feature_mapping:
                rename_dict[col] = feature_mapping[col]
            else:
                clean_name = col.lower().replace(' ', '_').replace('(', '').replace(')', '').replace('::', '_').replace('/', '_')
                if clean_name != col:
                    rename_dict[col] = clean_name
                    
        pred_df.rename(columns=rename_dict, inplace=True)
        pred_df = pred_df.fillna(0) # Ensure no NaNs break JSON serialization
        pred_data = pred_df.to_dict('records')
        pred_data = [{'system_id': system_id, 'user_id': user_id, **row} for row in pred_data]
        import re
        def safe_insert(data, depth=0):
            if depth > 10: return
            try:
                supabase.table('predictions').insert(data).execute()
            except Exception as e:
                m = re.search(r"Could not find the '(.+?)' column", str(e))
                if m:
                    col = m.group(1)
                    new_data = [{k:v for k,v in r.items() if k != col} for r in data]
                    safe_insert(new_data, depth + 1)
                else:
                    safe = ['timestamp', 'system_id', 'health_score', 'anomaly_score', 'status', 'user_id', 'value']
                    minimal = [{k:v for k,v in r.items() if k in safe} for r in data]
                    try: supabase.table('predictions').insert(minimal).execute()
                    except: pass

        safe_insert(pred_data)

        # Embed telemetry inside diagnostics as a special hidden entry to guarantee storage
        # in case the 'telemetry' column doesn't exist in Supabase
        telemetry_entry = {
            'component': '__TELEMETRY_DATA__',
            'severity': 'Info',
            'problem': 'Raw series data for charts',
            'solutions': [],
            'raw_series': pred_data
        }
        
        # --- SAFE REPORTS STORAGE ---
        def safe_insert_report(data):
            try:
                # 1. Get sample to detect columns (or try insert and prune)
                supabase.table('reports').insert(data).execute()
                print(f"[STORE] Master report saved for {system_id}")
            except Exception as e:
                err_msg = str(e)
                print(f"[STORE] Report insert error: {err_msg}")
                # Prune columns and retry
                m = re.search(r"Could not find the '(.+?)' column", err_msg)
                if m:
                    col = m.group(1)
                    print(f"[STORE] Pruning missing column '{col}' from report...")
                    new_data = {k:v for k,v in data.items() if k != col}
                    safe_insert_report(new_data)
                else:
                    # Final fallback to absolute minimums
                    try:
                        minimal = {k:v for k,v in data.items() if k in ['system_id', 'diagnostics', 'user_id', 'timestamp']}
                        supabase.table('reports').insert(minimal).execute()
                    except: pass
        
        health_val = float(latest_point['system_health'])
        report_data = {
            'system_id': system_id, 
            'latest_health': health_val,
            'status': str(latest_point['health_status']),
            'diagnostics': issues + [telemetry_entry], 
            'timestamp': float(latest_point['timestamp']), 
            'pdf_url': pdf_url, 
            'user_id': user_id
        }
        safe_insert_report(report_data)

        # --- BLOCKCHAIN INTEGRATION ---
        try:
            sentinel_ledger.add_block({
                "type": "Diagnostic Report",
                "system_id": system_id,
                "status": report_data['status'],
                "health": report_data['latest_health'],
                "user_id": user_id,
                "timestamp": report_data['timestamp']
            })
            print(f"[BLOCKCHAIN] New block added for {system_id}")
        except Exception as e:
            print(f"[BLOCKCHAIN] Error: {e}")

        # --- SMART ALERTS ---
        if report_data['latest_health'] < 85:
            severity = "CRITICAL" if report_data['latest_health'] < 70 else "WARNING"
            msg = f"Device {system_id} requires attention. Health: {report_data['latest_health']:.1f}%"
            notification_service.send_alert(email, msg, severity)
            
        # --- LEARNING SYSTEM ---
        if report_data['status'] == 'Critical':
            failure_type = "Unspecified Component Failure"
            if issues:
                failure_type = issues[0]['component']
            learning_system.record_failure(failure_type)

        return {
            "system_id": system_id,
            "summary": summary,
            "metrics": metrics,
            "latest_health": health_val,
            "diagnostics": issues,
            "pdf_url": pdf_url
        }
    except Exception as e:
        print(f"[ERROR] Process Data critical failure: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/get_predictions/{system_id:path}")
async def get_predictions(system_id: str, user_info: dict = Depends(get_current_user_role)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    
    limit = 0 # 0 means disabled in backend originally, but let's allow it to fetch 1000
    res = supabase.table('predictions').select('*').eq('system_id', system_id).order('timestamp', desc=True).limit(1000).execute()
    if not res.data:
        # Fallback: Check if we have embedded telemetry in diagnostics
        rep_res = supabase.table('reports').select('diagnostics').eq('system_id', system_id).order('created_at', desc=True).limit(1).execute()
        if rep_res.data and rep_res.data[0].get('diagnostics'):
            diags = rep_res.data[0]['diagnostics']
            # Find the special entry
            telemetry_entry = next((d for d in diags if d.get('component') == '__TELEMETRY_DATA__'), None)
            if telemetry_entry and telemetry_entry.get('raw_series'):
                return {"data": telemetry_entry['raw_series']}
        return {"data": []}
    # Return reversed data so it is chronological 
    return {"data": list(reversed(res.data))}

@app.get("/get_reports/{system_id:path}")
async def get_reports(system_id: str, user_info: dict = Depends(get_current_user_role)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    # Special case: fetch all reports across machines
    if system_id == "all":
        res = supabase.table('reports').select('*').order('created_at', desc=True).limit(50).execute()
        return {"reports": res.data}
    res = supabase.table('reports').select('*').eq('system_id', system_id).order('created_at', desc=True).limit(5).execute()
    return {"reports": res.data}

@app.delete("/delete_report/{system_id:path}")
async def delete_report(system_id: str, user_info: dict = Depends(get_current_user_role)):
    if not supabase:
        raise HTTPException(status_code=500, detail="Supabase not connected")
    
    if user_info['role'] not in ["Admin", "Supervisor", "Maintenance", "Operator", "Data Analyst"]:
         raise HTTPException(status_code=403, detail="Not authorized to delete files")

    try:
        print(f"[DELETE] Request to delete system_id: {system_id}")
        # Delete predictions first to avoid foreign key issues
        res_pred = supabase.table('predictions').delete().eq('system_id', system_id).execute()
        res_rep = supabase.table('reports').delete().eq('system_id', system_id).execute()
        
        print(f"[DELETE] Results for {system_id}: Reports: {len(res_rep.data or [])}, Predictions: {len(res_pred.data or [])}")
        return {
            "message": "Deleted successfully", 
            "system_id": system_id,
            "predictions_deleted": len(res_pred.data or []), 
            "reports_deleted": len(res_rep.data or [])
        }
    except Exception as e:
        print(f"[ERROR] Deleting report {system_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@app.get("/get_all_reports")
async def get_all_reports(user_info: dict = Depends(get_current_user_role)):
    if not supabase:
         raise HTTPException(status_code=500, detail="Supabase not connected")
    
    # Restrict fetching all reports
    if user_info['role'] not in ["Admin", "Supervisor", "Maintenance"]:
         raise HTTPException(status_code=403, detail="Not authorized to view all reports")

    res = supabase.table('reports').select('*').order('created_at', desc=True).limit(50).execute()
    return {"reports": res.data}

class UpdateRoleRequest(BaseModel):
    role: str

@app.get("/api/users")
async def get_users(user_info: dict = Depends(get_current_user_role)):
    if user_info['role'] != "Admin":
         raise HTTPException(status_code=403, detail="Not Admim")
    res = supabase.table('profiles').select('*').execute()
    
    users = res.data
    admin_emails = _admin_emails()
    primary_admin = sorted(admin_emails)[0] if admin_emails else "abdallahelsaiyd93@gmail.com"
    if not any((u.get('email') or '').strip().lower() in admin_emails for u in users):
         users.insert(0, {
             "id": "super-admin",
             "email": primary_admin,
             "role": "Admin",
             "full_name": "Super Admin",
             "phone_number": "System Default"
         })
         
    return {"users": users}

@app.put("/api/users/{user_id}")
async def update_user_role(user_id: str, req: UpdateRoleRequest, user_info: dict = Depends(get_current_user_role)):
    if user_info['role'] != "Admin":
         raise HTTPException(status_code=403, detail="Not Admin")
    res = supabase.table('profiles').update({'role': req.role}).eq('id', user_id).execute()
    return {"message": "Updated"}

@app.post("/api/admin/reset_system")
async def reset_system(user_info: dict = Depends(get_current_user_role)):
    if user_info['role'] != "Admin":
         raise HTTPException(status_code=403, detail="Only Admins can reset the system")
    
    try:
        # Wipe all records
        res_pred = supabase.table('predictions').delete().neq('system_id', '_FORCE_WIPE_').execute()
        res_rep = supabase.table('reports').delete().neq('system_id', '_FORCE_WIPE_').execute()
        
        return {
            "message": "System reset successful. All industrial data has been wiped.",
            "reports_cleared": len(res_rep.data or []),
            "predictions_cleared": len(res_pred.data or [])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/users/{user_id}")
async def delete_user(user_id: str, user_info: dict = Depends(get_current_user_role)):
    if user_info['role'] != "Admin":
         raise HTTPException(status_code=403, detail="Not Admin")
    # Delete from auth via admin api
    try:
        supabase.auth.admin.delete_user(user_id)
        # Cascade deletes user_profile if set up, but let's be explicit
        supabase.table('profiles').delete().eq('id', user_id).execute()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    return {"message": "Deleted"}

@app.get("/api/machines")
async def get_machines(user_info: dict = Depends(get_current_user_role)):
    try:
        # Select all columns safely; handle missing ones in Python
        res = supabase.table('reports').select('*').order('created_at', desc=True).limit(200).execute()
        
        machines = []
        seen = set()
        for r in res.data:
            sys_id = r.get('system_id')
            if sys_id and sys_id not in seen:
                # Get the health score, checking multiple common names
                h_score = r.get('latest_health') or r.get('health_score') or r.get('health')
                if h_score is None:
                    h_score = 100.0
                
                machines.append({
                    "system_id": sys_id,
                    "created_at": r.get('created_at'),
                    "health_score": h_score,
                    "diagnostics": r.get('diagnostics', [])
                })
                seen.add(sys_id)
        return {"machines": machines}
    except Exception as e:
        print(f"[ERROR] get_machines failed: {e}")
        return {"machines": [], "error": str(e)}

@app.get("/api/get_my_role")
async def get_my_role(user_info: dict = Depends(get_current_user_role)):
     return {"role": user_info['role'], "email": user_info['email']}

@app.get("/api/public-url")
async def get_public_url():
    """Return frontend URL for QR code"""
    import socket
    import os
    try:
        # Get hostname
        hostname = socket.gethostname()
        # Get local IP by connecting to Google DNS
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        local_ip = s.getsockname()[0]
        s.close()
        
        # Return IP with port
        frontend_url = f"http://{local_ip}:5176"
        return {
            "frontend_url": frontend_url,
            "local_ip": local_ip,
            "hostname": hostname,
            "port": 5176
        }
    except Exception as e:
        # Fallback
        return {
            "frontend_url": "http://127.0.0.1:5176",
            "local_ip": "127.0.0.1",
            "error": str(e)
        }

# Tunnel management using ngrok (with auth token - no warning page)
from pyngrok import ngrok

# ngrok auth token - configure once
NGROK_AUTH_TOKEN = "3CgEEj2owN0NOK3izfoOk8AAAhU_6bcTPvzYGgryCT9EkEx9B"
ngrok.set_auth_token(NGROK_AUTH_TOKEN)

# Store active tunnel
tunnel_process = None
tunnel_public_url = None

class NgrokRequest(BaseModel):
    port: int = 5176

@app.post("/api/start_ngrok")
async def start_ngrok(req: NgrokRequest):
    """Start ngrok tunnel (no warning page with auth token)"""
    global tunnel_process, tunnel_public_url

    # Check if already running
    if tunnel_process is not None:
        return {"url": tunnel_public_url, "status": "already_running"}

    try:
        # Start ngrok tunnel - connects directly without warning page
        tunnel_process = ngrok.connect(req.port, "http")
        tunnel_public_url = tunnel_process.public_url
        
        return {"url": tunnel_public_url, "status": "started"}

    except Exception as e:
        return {"error": f"Failed to start ngrok: {str(e)}"}

@app.post("/api/stop_ngrok")
async def stop_ngrok():
    """Stop ngrok tunnel"""
    global tunnel_process, tunnel_public_url

    if tunnel_process is not None:
        try:
            ngrok.disconnect(tunnel_public_url)
            ngrok.kill()
        except:
            pass
        finally:
            tunnel_process = None
            tunnel_public_url = None

    return {"status": "stopped"}

@app.get("/api/ngrok_status")
async def ngrok_status():
    """Check if ngrok tunnel is running"""
    global tunnel_process, tunnel_public_url

    if tunnel_process is None:
        return {"running": False}

    # Try to get tunnels list
    try:
        tunnels = ngrok.get_tunnels()
        if tunnels:
            return {"running": True, "url": tunnel_public_url}
        else:
            tunnel_process = None
            tunnel_public_url = None
            return {"running": False}
    except:
        tunnel_process = None
        tunnel_public_url = None
        return {"running": False}

# Chat API for AI Assistant
class ChatRequest(BaseModel):
    message: str
    language: str = "en"  # Default to English

class ChatResponse(BaseModel):
    response: str
    timestamp: str
    language: str

# Multilingual knowledge base
CHATBOT_KB = {
    "en": {
        "health": "The Health Score is calculated based on sensor data analysis including vibration, temperature, and operational metrics. A score above 85% indicates excellent condition, 70-85% needs attention, and below 70% requires immediate maintenance intervention.",
        "critical": "Critical status means the machine's health score is below 70%. This indicates potential imminent failure. Immediate action is required: inspect the machine, check alerts page for detailed diagnostics, and schedule emergency maintenance if necessary.",
        "warning": "Warning status indicates a health score between 70-85%. The machine is still operational but showing signs of degradation. Schedule maintenance within the next few days to prevent further deterioration.",
        "rul": "RUL (Remaining Useful Life) is our AI-powered prediction of how many operational cycles or hours the machine has before potential failure. It's calculated based on current health trends and historical degradation patterns.",
        "report": "Maintenance reports include: 1) Health trends over time, 2) Current diagnostic findings, 3) AI recommendations, 4) Predicted maintenance schedules. Generate reports from the device details page or reports section.",
        "sensor": "Our system monitors key sensors: Vibration (detects mechanical issues), Temperature (overheating detection), Pressure (operational efficiency), and operational cycles. View detailed sensor data in the device details page.",
        "maintenance": "AI maintenance recommendations are based on: 1) Current health scores, 2) Historical performance data, 3) Predicted failure patterns, 4) Optimal maintenance windows. Follow the recommended schedule to maximize machine uptime.",
        "alert": "Alerts are automatically generated when: 1) Health scores drop below thresholds, 2) Anomalies are detected in sensor data, 3) Predicted failure is imminent. Check the Alerts page for detailed information and recommended actions.",
        "pdf": "PDF reports can be downloaded from each device's detail page. Reports include full diagnostics, health trends, AI predictions, and actionable recommendations. They can be shared with maintenance teams.",
        "dashboard": "The Dashboard shows: 1) All registered machines, 2) Their current health status, 3) Critical alerts, 4) User management (Admin only). Use it to get a quick overview of your fleet's condition.",
        "user": "User roles: Admin (full access), Supervisor (monitoring and reports), Maintenance (technical access), Operator (basic viewing). Contact your Admin for role changes.",
        "prediction": "AI predictions analyze historical data to forecast: 1) When maintenance is needed, 2) Expected RUL, 3) Optimal maintenance windows, 4) Potential failure points. Predictions improve with more data.",
        "vibration": "Vibration sensors detect mechanical issues like bearing wear, misalignment, or imbalance. High vibration levels indicate potential mechanical failure. Monitor vibration trends in sensor data charts.",
        "temperature": "Temperature monitoring detects overheating, which can indicate lubrication issues, electrical problems, or excessive load. Normal operating temperature varies by machine type.",
        "where": "To find anything in the app:\n\n1. **Devices** → Click 'Devices' in sidebar to see all machines\n2. **Reports** → Click 'Reports' for maintenance reports\n3. **Alerts** → Click 'Alerts' for warnings and notifications\n4. **Settings** → Click 'Settings' (gear icon) to change preferences\n5. **Admin Panel** → Click 'Dashboard' (Admin only) to manage users",
        "how to": "Need help navigating? Here's how to find things:\n\n📱 **See all machines** → Click 'Devices' in the sidebar\n📊 **View health data** → Click on any device name\n🚨 **Check alerts** → Click 'Alerts' in sidebar\n📄 **Generate reports** → Go to 'Reports' or device details\n⚙️ **Change settings** → Click gear icon in top right\n👥 **Manage users** → Admin: click 'Dashboard'",
        "find": "To locate features in SmartMaint:\n\n🔍 **Search devices** → Use search box in 'Devices' page\n📈 **View charts** → Click any device → 'View Sensor Data'\n📋 **Download PDF** → Device details → 'Download PDF' button\n🔔 **See notifications** → Click bell icon in header\n🌐 **Change language** → Click globe icon in header",
    },
    "ar": {
        "health": "مؤشر الصحة يُحسب بناءً على تحليل بيانات الحساسات. النتيجة فوق 85% ممتازة، 70-85% تحتاج اهتمام، وأقل من 70% تتطلب صيانة فورية.",
        "critical": "الحالة الخطيرة تعني أن صحة الماكينة أقل من 70%. التدخل الفوري مطلوب لمنع العطل. تحقق من صفحة التنبيهات للتشخيص التفصيلي.",
        "warning": "حالة التحذير تشير إلى صحة بين 70-85%. الجهاز يعمل لكن يظهر علامات تدهور. جدول صيانة قريباً لمنع المزيد.",
        "rul": "العمر المتبقي (RUL) هو توقع الذكاء الاصطناعي لعدد الدورات/الساعات المتبقية قبل العطل المحتمل.",
        "report": "يمكنك إنشاء تقارير الصيانة من صفحة التقارير. تشمل التقارير التشخيصات والتوصيات واتجاهات الصحة.",
        "sensor": "بيانات الحساسات تشمل الاهتزاز، الحرارة، الضغط، ومؤشرات التشغيل. شاهد البيانات التفصيلية في صفحة تفاصيل الجهاز.",
        "maintenance": "توصيات الصيانة يولدها الذكاء الاصطناعي بناءً على حالة الصحة الحالية والبيانات التاريخية. تحقق من صفحة تفاصيل الجهاز للتوصيات المحددة.",
        "alert": "التنبيهات تُنشأ عندما تنخفض نتائج الصحة أو يُكتشف شذوذ. شاهد جميع التنبيهات في صفحة التنبيهات.",
        "pdf": "يمكنك تحميل تقارير PDF من صفحة تفاصيل الجهاز. كل تقرير يشمل التشخيص الكامل والتوصيات.",
        "dashboard": "لوحة التحكم تعرض: 1) جميع الأجهزة المسجلة، 2) حالة الصحة الحالية، 3) التنبيهات الحرجة، 4) إدارة المستخدمين (للأدمن فقط). استخدمها للحصول على نظرة عامة سريعة.",
        "user": "أدوار المستخدمين: الأدمن (وصول كامل)، المشرف (المراقبة والتقارير)، الصيانة (الوصول التقني)، المشغل (عرض أساسي). تواصل مع الأدمن لتغيير الأدوار.",
        "prediction": "توقعات الذكاء الاصطناعي تحلل البيانات التاريخية للتنبؤ: 1) متى تحتاج الصيانة، 2) العمر المتبقي المتوقع، 3) نوافذ الصيانة المثلى، 4) نقاط العطل المحتملة. التوقعات تتحسن مع المزيد من البيانات.",
        "vibration": "حساسات الاهتزاز تكتشف مشاكل ميكانيكية مثل تآكل المحامل، عدم المحاذاة، أو الاختلال. مستويات الاهتزاز العالية تشير إلى عطل ميكانيكي محتمل.",
        "temperature": "مراقبة الحرارة تكتشف ارتفاع الحرارة، مما قد يشير إلى مشاكل التزييت، مشاكل كهربائية، أو حمل زائد.",
        "where": "للعثور على أي شيء في التطبيق:\n\n1. **الأجهزة** → اضغط 'Devices' في الشريط الجانبي\n2. **التقارير** → اضغط 'Reports' لتقارير الصيانة\n3. **التنبيهات** → اضغط 'Alerts' للتحذيرات\n4. **الإعدادات** → اضغط أيقونة التروس لتغيير التفضيلات\n5. **لوحة الإدارة** → اضغط 'Dashboard' (للأدمن فقط)",
        "how to": "تحتاج مساعدة في التنقل؟ إليك كيفية العثور على الأشياء:\n\n📱 **رؤية جميع الأجهزة** → اضغط 'Devices' في الشريط\n📊 **عرض بيانات الصحة** → اضغط على اسم أي جهاز\n🚨 **التحقق من التنبيهات** → اضغط 'Alerts'\n📄 **إنشاء تقارير** → اذهب إلى 'Reports' أو تفاصيل الجهاز\n⚙️ **تغيير الإعدادات** → اضغط أيقونة التروس في الأعلى\n👥 **إدارة المستخدمين** → الأدمن: اضغط 'Dashboard'",
        "find": "لتحديد موقع الميزات:\n\n🔍 **البحث عن الأجهزة** → استخدم مربع البحث في 'Devices'\n📈 **عرض الرسوم البيانية** → اضغط أي جهاز → 'View Sensor Data'\n📋 **تحميل PDF** → تفاصيل الجهاز → زر 'Download PDF'\n🔔 **رؤية الإشعارات** → اضغط أيقونة الجرس\n🌐 **تغيير اللغة** → اضغط أيقونة الكرة الأرضية",
    },
    "fr": {
        "health": "Le Score de Santé est calculé basé sur l'analyse des données des capteurs. Un score au-dessus de 85% est excellent, 70-85% nécessite attention, et en-dessous de 70% requiert maintenance immédiate.",
        "critical": "Le statut Critique signifie que la santé de la machine est sous 70%. Intervention immédiate requise pour prévenir la panne. Vérifiez la page Alertes pour le diagnostic détaillé.",
        "warning": "Le statut Avertissement indique une santé entre 70-85%. La machine fonctionne encore mais montre des signes de dégradation. Planifiez maintenance bientôt.",
        "rul": "RUL (Vie Utile Restante) est notre prédiction IA de combien de cycles/heures la machine a avant panne potentielle.",
        "report": "Vous pouvez générer des rapports de maintenance depuis la page Rapports. Les rapports incluent diagnostics, recommandations, et tendances de santé.",
        "sensor": "Les données des capteurs incluent vibration, température, pression, et métriques opérationnelles. Voir les données détaillées dans la page détails de l'appareil.",
        "maintenance": "Les recommandations de maintenance sont générées par IA basées sur l'état de santé actuel et données historiques. Vérifiez la page détails pour recommandations spécifiques.",
        "alert": "Les alertes sont générées quand les scores de santé baissent ou des anomalies sont détectées. Voir toutes les alertes dans la page Alertes.",
        "pdf": "Vous pouvez télécharger des rapports PDF depuis la page détails de l'appareil. Chaque rapport inclut diagnostic complet et recommandations.",
        "dashboard": "Le Tableau de Bord affiche: 1) Toutes les machines enregistrées, 2) Leur état de santé actuel, 3) Alertes critiques, 4) Gestion utilisateurs (Admin seulement). Utilisez-le pour une vue d'ensemble rapide.",
        "user": "Rôles utilisateurs: Admin (accès complet), Superviseur (surveillance et rapports), Maintenance (accès technique), Opérateur (vue basique). Contactez votre Admin pour changements de rôles.",
        "prediction": "Les prédictions IA analysent les données historiques pour prévoir: 1) Quand la maintenance est nécessaire, 2) RUL attendue, 3) Fenêtres de maintenance optimales, 4) Points de panne potentiels. Les prédictions s'améliorent avec plus de données.",
        "vibration": "Les capteurs de vibration détectent problèmes mécaniques comme usure roulements, désalignement, ou déséquilibre. Hauts niveaux de vibration indiquent panne mécanique potentielle.",
        "temperature": "La surveillance de température détecte surchauffe, ce qui peut indiquer problèmes de lubrification, problèmes électriques, ou charge excessive.",
        "where": "Pour trouver quoi que ce soit dans l'app:\n\n1. **Appareils** → Cliquez 'Devices' dans la barre latérale\n2. **Rapports** → Cliquez 'Reports' pour rapports maintenance\n3. **Alertes** → Cliquez 'Alerts' pour avertissements\n4. **Paramètres** → Cliquez icône engrenage pour préférences\n5. **Panneau Admin** → Cliquez 'Dashboard' (Admin seulement)",
        "how to": "Besoin d'aide pour naviguer? Voici comment trouver les choses:\n\n📱 **Voir tous appareils** → Cliquez 'Devices' dans la barre\n📊 **Voir données santé** → Cliquez sur nom d'appareil\n🚨 **Vérifier alertes** → Cliquez 'Alerts'\n📄 **Générer rapports** → Allez à 'Reports' ou détails appareil\n⚙️ **Changer paramètres** → Cliquez icône engrenage en haut\n👥 **Gérer utilisateurs** → Admin: cliquez 'Dashboard'",
        "find": "Pour localiser les fonctionnalités:\n\n🔍 **Rechercher appareils** → Utilisez boîte recherche dans 'Devices'\n📈 **Voir graphiques** → Cliquez appareil → 'View Sensor Data'\n📋 **Télécharger PDF** → Détails appareil → bouton 'Download PDF'\n🔔 **Voir notifications** → Cliquez icône cloche\n🌐 **Changer langue** → Cliquez icône globe",
    },
    "es": {
        "health": "La Puntuación de Salud se calcula basada en análisis de datos de sensores. Una puntuación sobre 85% es excelente, 70-85% necesita atención, y debajo de 70% requiere mantenimiento inmediato.",
        "critical": "El estado Crítico significa que la salud de la máquina está debajo de 70%. Se requiere intervención inmediata para prevenir fallo. Verifique página Alertas para diagnóstico detallado.",
        "warning": "El estado Advertencia indica salud entre 70-85%. La máquina aún funciona pero muestra signos de degradación. Programe mantenimiento pronto.",
        "rul": "RUL (Vida Útil Restante) es nuestra predicción IA de cuántos ciclos/horas tiene la máquina antes de fallo potencial.",
        "report": "Puede generar informes de mantenimiento desde la página Informes. Los informes incluyen diagnósticos, recomendaciones, y tendencias de salud.",
        "sensor": "Los datos de sensores incluyen vibración, temperatura, presión, y métricas operacionales. Ver datos detallados en página detalles del dispositivo.",
        "maintenance": "Las recomendaciones de mantenimiento son generadas por IA basadas en estado de salud actual y datos históricos. Verifique página detalles para recomendaciones específicas.",
        "alert": "Las alertas se generan cuando las puntuaciones de salud bajan o anomalías son detectadas. Ver todas las alertas en página Alertas.",
        "pdf": "Puede descargar informes PDF desde la página detalles del dispositivo. Cada informe incluye diagnóstico completo y recomendaciones.",
        "dashboard": "El Panel muestra: 1) Todos los dispositivos registrados, 2) Su estado de salud actual, 3) Alertas críticas, 4) Gestión de usuarios (Admin solamente). Úselo para una visión general rápida.",
        "user": "Roles de usuario: Admin (acceso completo), Supervisor (monitoreo e informes), Mantenimiento (acceso técnico), Operador (vista básica). Contacte su Admin para cambios de roles.",
        "prediction": "Las predicciones IA analizan datos históricos para pronosticar: 1) Cuándo se necesita mantenimiento, 2) RUL esperada, 3) Ventanas de mantenimiento óptimas, 4) Puntos de fallo potenciales. Las predicciones mejoran con más datos.",
        "vibration": "Los sensores de vibración detectan problemas mecánicos como desgaste de rodamientos, desalineación, o desequilibrio. Altos niveles de vibración indican fallo mecánico potencial.",
        "temperature": "El monitoreo de temperatura detecta sobrecalentamiento, lo cual puede indicar problemas de lubricación, problemas eléctricos, o carga excesiva.",
        "where": "Para encontrar cualquier cosa en la app:\n\n1. **Dispositivos** → Haga clic 'Devices' en barra lateral\n2. **Informes** → Haga clic 'Reports' para informes mantenimiento\n3. **Alertas** → Haga clic 'Alerts' para advertencias\n4. **Configuración** → Haga clic icono engranaje para preferencias\n5. **Panel Admin** → Haga clic 'Dashboard' (Admin solamente)",
        "how to": "¿Necesita ayuda para navegar? Así es como encontrar cosas:\n\n📱 **Ver todos dispositivos** → Haga clic 'Devices' en barra\n📊 **Ver datos salud** → Haga clic en nombre de dispositivo\n🚨 **Verificar alertas** → Haga clic 'Alerts'\n📄 **Generar informes** → Vaya a 'Reports' o detalles dispositivo\n⚙️ **Cambiar configuración** → Haga clic icono engranaje arriba\n👥 **Gestionar usuarios** → Admin: haga clic 'Dashboard'",
        "find": "Para localizar características:\n\n🔍 **Buscar dispositivos** → Use caja búsqueda en 'Devices'\n📈 **Ver gráficos** → Haga clic dispositivo → 'View Sensor Data'\n📋 **Descargar PDF** → Detalles dispositivo → botón 'Download PDF'\n🔔 **Ver notificaciones** → Haga clic icono campana\n🌐 **Cambiar idioma** → Haga clic icono globo",
    },
    "de": {
        "health": "Der Gesundheitswert wird basierend auf Sensordatenanalyse berechnet. Ein Wert über 85% ist ausgezeichnet, 70-85% braucht Aufmerksamkeit, und unter 70% erfordert sofortige Wartung.",
        "critical": "Kritischer Status bedeutet, dass die Maschinengesundheit unter 70% ist. Sofortiges Eingreifen ist erforderlich, um Ausfall zu verhindern. Überprüfen Sie die Alarmseite für detaillierte Diagnose.",
        "warning": "Warnungsstatus zeigt Gesundheit zwischen 70-85%. Die Maschine läuft noch, zeigt aber Abbausymptome. Planen Sie bald Wartung.",
        "rul": "RUL (Restliche Nutzungsdauer) ist unsere KI-Vorhersage, wie viele Zyklen/Stunden die Maschine vor potenziellem Ausfall hat.",
        "report": "Sie können Wartungsberichte von der Berichtsseite erstellen. Berichte umfassen Diagnosen, Empfehlungen, und Gesundheitstrends.",
        "sensor": "Sensordaten umfassen Vibration, Temperatur, Druck, und Betriebsmetriken. Detaillierte Daten in der Gerätedetailseite ansehen.",
        "maintenance": "Wartungsempfehlungen werden von KI basierend auf aktuellem Gesundheitsstatus und historischen Daten generiert. Überprüfen Sie Details für spezifische Empfehlungen.",
        "alert": "Alarme werden erzeugt, wenn Gesundheitswerte fallen oder Anomalien erkannt werden. Alle Alarme in der Alarmseite ansehen.",
        "pdf": "Sie können PDF-Berichte von der Gerätedetailseite herunterladen. Jeder Bericht umfasst vollständige Diagnose und Empfehlungen.",
        "dashboard": "Das Dashboard zeigt: 1) Alle registrierten Geräte, 2) Ihren aktuellen Gesundheitsstatus, 3) Kritische Alarme, 4) Benutzerverwaltung (nur Admin). Verwenden Sie es für einen schnellen Überblick.",
        "user": "Benutzerrollen: Admin (vollständiger Zugriff), Supervisor (Überwachung und Berichte), Wartung (technischer Zugriff), Betreiber (Basisansicht). Kontaktieren Sie Ihren Admin für Rollenänderungen.",
        "prediction": "KI-Vorhersagen analysieren historische Daten, um zu prognostizieren: 1) Wann Wartung benötigt wird, 2) Erwartete RUL, 3) Optimale Wartungsfenster, 4) Potenzielle Ausfallpunkte. Vorhersagen verbessern sich mit mehr Daten.",
        "vibration": "Vibrationssensoren erkennen mechanische Probleme wie Lagerverschleiß, Fehlausrichtung, oder Unwucht. Hohe Vibration zeigt potenziellen mechanischen Ausfall.",
        "temperature": "Temperaturüberwachung erkennt Überhitzung, was auf Schmierprobleme, elektrische Probleme, oder Überlastung hinweisen kann.",
        "where": "Um etwas in der App zu finden:\n\n1. **Geräte** → Klicken Sie 'Devices' in der Seitenleiste\n2. **Berichte** → Klicken Sie 'Reports' für Wartungsberichte\n3. **Alarme** → Klicken Sie 'Alerts' für Warnungen\n4. **Einstellungen** → Klicken Sie Zahnrad-Symbol für Einstellungen\n5. **Admin-Panel** → Klicken Sie 'Dashboard' (nur Admin)",
        "how to": "Brauchen Sie Navigationshilfe? So finden Sie Dinge:\n\n📱 **Alle Geräte sehen** → Klicken Sie 'Devices' in der Seitenleiste\n📊 **Gesundheitsdaten ansehen** → Klicken Sie auf Gerätenamen\n🚨 **Alarme prüfen** → Klicken Sie 'Alerts'\n📄 **Berichte erstellen** → Gehen Sie zu 'Reports' oder Gerätedetails\n⚙️ **Einstellungen ändern** → Klicken Sie Zahnrad-Symbol oben\n👥 **Benutzer verwalten** → Admin: klicken Sie 'Dashboard'",
        "find": "Um Funktionen zu finden:\n\n🔍 **Geräte suchen** → Verwenden Sie Suchbox in 'Devices'\n📈 **Diagramme ansehen** → Klicken Sie Gerät → 'View Sensor Data'\n📋 **PDF herunterladen** → Gerätedetails → 'Download PDF' Button\n🔔 **Benachrichtigungen sehen** → Klicken Sie Glocken-Symbol\n🌐 **Sprache ändern** → Klicken Sie Globus-Symbol",
    }
}

# Store conversation context for dynamic responses
conversation_context: dict = {}

def generate_ai_response(message: str, lang_code: str, kb: dict, session_id: str = "default") -> str:
    """Generate contextual AI-like response based on user intent"""
    import random
    message_lower = message.lower()
    
    # Intent detection
    intents = {
        "greeting": ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 
                     'مرحبا', 'اهلا', 'سلام', 'bonjour', 'salut', 'hola', 'buenos', 'guten tag', 'hallo'],
        "health_query": ['health', 'score', 'status', 'condition', 'how is', 'working', 'performance',
                         'صحة', 'حالة', 'نسبة', 'fonctionne', 'etat', 'salud', 'estado', 'gesundheit'],
        "prediction_query": ['predict', 'rul', 'remaining', 'future', 'when will', 'how long', 'life',
                             'توقع', 'متبقي', 'مستقبل', 'predire', 'restant', 'prediccion', 'vorhersage'],
        "alert_query": ['alert', 'warning', 'critical', 'problem', 'issue', 'error', 'broken', 'fail',
                        'تنبيه', 'تحذير', 'مشكلة', 'عطل', 'alerte', 'probleme', 'alarma', 'warnung'],
        "report_query": ['report', 'pdf', 'download', 'document', 'generate', 'create',
                         'تقرير', 'pdf', 'rapport', 'documento', 'informe', 'bericht'],
        "navigation": ['where', 'how to', 'find', 'go to', 'locate', 'access', 'open', 'navigate',
                       'page', 'screen', 'menu', 'أين', 'كيف', 'finden', 'wo', 'donde', 'où', 'comment'],
        "sensor_query": ['sensor', 'vibration', 'temperature', 'pressure', 'reading', 'data', 'measure',
                         'حساس', 'اهتزاز', 'حرارة', 'capteur', 'sensor', 'vibracion', 'temperatura'],
        "maintenance_query": ['maintenance', 'repair', 'fix', 'service', 'schedule', 'when to', 'how often',
                               'صيانة', 'إصلاح', 'maintenance', 'reparation', 'mantenimiento', 'wartung'],
        "thanks": ['thanks', 'thank you', 'appreciate', 'good job', 'well done', 'great',
                   'شكرا', 'متشكر', 'merci', 'gracias', 'danke'],
    }
    
    # Detect intent
    detected_intent = None
    intent_scores = {}
    for intent, keywords in intents.items():
        score = sum(1 for kw in keywords if kw in message_lower)
        if score > 0:
            intent_scores[intent] = score
    
    if intent_scores:
        detected_intent = max(intent_scores, key=intent_scores.get)
    
    # Response templates by language
    responses_templates = {
        "en": {
            "greeting": [
                "Hello! I'm your SmartMaint AI assistant. I can help with machine health monitoring, maintenance predictions, generating reports, and navigating the system. What would you like to know?",
                "Hi there! Ready to help you with predictive maintenance. Ask me about machine health, sensor data, reports, or how to use any feature!",
                "Hey! I'm here to assist with your maintenance operations. I can explain health scores, predict failures, or guide you through the system. What's on your mind?",
            ],
            "health_query": [
                f"{kb.get('health', 'Health scores are calculated from sensor data. Scores above 85% are excellent, 70-85% need attention, below 70% require immediate action.')}",
                "Health scores reflect your machines' overall condition. I analyze vibration, temperature, pressure, and operational data. Would you like to know about a specific machine?",
                "Your machine health is determined by multiple sensors. High vibration or temperature can indicate developing problems. Check device details for specific trends.",
            ],
            "prediction_query": [
                f"{kb.get('rul', 'RUL predicts how many operational cycles remain before potential failure.')}",
                "Our AI analyzes historical patterns to predict when maintenance is needed. Predictions improve as more data is collected. Request predictions from any device's detail page.",
                "Predictive maintenance helps you plan ahead. By analyzing sensor data trends, we forecast optimal maintenance windows and prevent unexpected failures.",
            ],
            "alert_query": [
                f"{kb.get('critical', 'Critical alerts (below 70% health) require immediate attention.')} {kb.get('warning', 'Warning alerts (70-85%) should be addressed soon.')}",
                "Alerts generate automatically when sensors exceed thresholds or health drops. Check the Alerts page to see all current issues prioritized by severity.",
                "Alerts include severity level (Critical/Warning/Info), affected machine, and recommended actions. Click any alert for more details.",
            ],
            "sensor_query": [
                f"{kb.get('sensor', 'We monitor vibration, temperature, pressure, and operational cycles.')}",
                "Sensors continuously collect machine data. Vibration detects mechanical issues, temperature spots overheating, pressure monitors efficiency.",
                "Each sensor provides crucial insights. High vibration might indicate bearing issues, temperature spikes could mean lubrication problems.",
            ],
            "maintenance_query": [
                f"{kb.get('maintenance', 'AI recommendations are based on health scores, historical data, and predicted failure patterns.')}",
                "The system recommends maintenance based on actual machine condition rather than fixed schedules. This prevents unexpected failures and unnecessary servicing.",
                "Optimal maintenance windows are calculated by analyzing degradation patterns. This maximizes uptime and minimizes costs.",
            ],
            "navigation": [
                kb.get('where', 'Use the sidebar: Devices for machines, Reports for documentation, Alerts for notifications.'),
                "Need help finding something? Try: Devices (machine list), Alerts (warnings), Reports (PDFs), Dashboard (admin features).",
                "Access all features from the left sidebar. Click any device name for detailed health data and sensor readings.",
            ],
            "thanks": [
                "You're welcome! I'm here anytime you need help with predictive maintenance. Feel free to ask more questions!",
                "Glad I could help! Don't hesitate to ask if you need more information about your machines or the system.",
                "My pleasure! Happy to assist with keeping your machines running smoothly. Any other questions?",
            ],
            "general": [
                "That's an interesting question about maintenance operations. I specialize in predictive maintenance, health monitoring, and system navigation. What specific aspect interests you?",
                "I can provide detailed information about health scores, predictions, reports, and using the interface. Tell me more about what you're trying to accomplish.",
                "Thanks for your question! I'm designed to help with SmartMaint's predictive maintenance features. What would you like to explore?",
            ],
        },
        "ar": {
            "greeting": [
                "أهلاً! أنا مساعد SmartMaint الذكي. يمكنني مساعدتك في مراقبة صحة المعدات، توقعات الصيانة، إنشاء التقارير. ماذا تريد أن تعرف؟",
                "مرحباً! جاهز لمساعدتك في الصيانة التنبؤية. اسألني عن صحة المعدات، بيانات الحساسات، أو كيفية استخدام أي ميزة!",
            ],
            "health_query": [
                f"{kb.get('health', 'مؤشرات الصحة تُحسب من بيانات الحساسات. النتيجة فوق 85% ممتازة، 70-85% تحتاج اهتمام، أقل من 70% تتطلب صيانة فورية.')}",
                "درجات الصحة تعكس الحالة العامة لمعداتك. أحلل الاهتزاز والحرارة والضغط لإعطائك تقييماً شاملاً.",
            ],
            "general": [
                "شكراً على سؤالك! أنا مصمم للمساعدة في ميزات الصيانة التنبؤية. ما الجانب المحدد الذي يهمك؟",
                "أفهم أنك تسأل عن نظام الصيانة. يمكنني تقديم معلومات تفصيلية عن درجات الصحة والتنبؤات والتقارير.",
            ],
        },
    }
    
    # Select response
    lang_templates = responses_templates.get(lang_code, responses_templates["en"])
    
    if detected_intent and detected_intent in lang_templates:
        return random.choice(lang_templates[detected_intent])
    else:
        return random.choice(lang_templates.get("general", ["I understand your question. How can I help you today?"]))

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(req: ChatRequest):
    """
    AI Chat Assistant for SmartMaint - Multilingual with Dynamic Response Generation
    Generates contextual responses based on user queries using AI-like response generation
    """
    message = req.message.lower()
    lang_code = req.language if req.language in CHATBOT_KB else "en"
    kb = CHATBOT_KB[lang_code]
    
    # First, try to match specific technical queries with KB for accuracy
    best_match_count = 0
    kb_response = None
    
    for key, response in kb.items():
        key_words = key.split()
        match_count = sum(1 for word in key_words if word in message)
        if match_count > best_match_count:
            best_match_count = match_count
            kb_response = response
    
    # If strong KB match found, use it; otherwise generate dynamic response
    if best_match_count >= 2:
        response_text = kb_response
    else:
        # Generate dynamic contextual response
        response_text = generate_ai_response(message, lang_code, kb, session_id="user_session")
    
    return ChatResponse(
        response=response_text,
        timestamp=time.strftime("%Y-%m-%d %H:%M:%S"),
        language=lang_code
    )

# --- NEW FEATURES ENDPOINTS ---

@app.get("/api/blockchain")
async def get_blockchain(user_info: dict = Depends(get_current_user_role)):
    """Retrieve the immutable maintenance ledger."""
    return {
        "chain": sentinel_ledger.get_chain_json(),
        "is_valid": sentinel_ledger.is_chain_valid(),
        "length": len(sentinel_ledger.chain)
    }

@app.get("/api/notifications")
async def get_notifications(user_info: dict = Depends(get_current_user_role)):
    """Retrieve smart alert history."""
    return {"notifications": notification_service.get_history()}

@app.get("/api/learning")
async def get_learning_metrics(user_info: dict = Depends(get_current_user_role)):
    """Retrieve AI learning progress and failure distribution."""
    return learning_system.get_metrics()

@app.post("/api/blockchain/maintenance")
async def record_maintenance(req: dict, user_info: dict = Depends(get_current_user_role)):
    """Manually record a maintenance action in the blockchain."""
    system_id = req.get("system_id", "Unknown")
    action = req.get("action", "General Maintenance")
    
    block = sentinel_ledger.add_block({
        "type": "Maintenance Action",
        "system_id": system_id,
        "action": action,
        "user_id": user_info['user_id'],
        "timestamp": time.time()
    })
    
    return {"message": "Maintenance recorded in blockchain", "block_index": block.index}

# SPA Catch-all: Route all non-API requests to index.html for frontend routing
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    # Check if request is for static file first
    file_path = os.path.join(STATIC_DIR, full_path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
        
    # Serve index.html for all other paths (except API)
    if not full_path.startswith("api/"):
        index_path = os.path.join(STATIC_DIR, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)
            
    return {"error": "Not Found", "docs": "/docs"}

if os.path.exists(STATIC_DIR):
    # Mount assets and static files 
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    try:
        print(f"[INFO] Serving SPA with HTML5 routing support")
    except:
        pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)