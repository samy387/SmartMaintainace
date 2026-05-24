import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

def check_db():
    print("--- DATABASE CHECK ---")
    try:
        res = supabase.table('reports').select('*').limit(5).execute()
        print(f"Reports found: {len(res.data or [])}")
        for r in res.data:
            print(f"Machine: {r.get('system_id')} | Date: {r.get('created_at')} | Health: {r.get('latest_health')}")
        
        pres = supabase.table('predictions').select('system_id').limit(1).execute()
        print(f"Predictions check: {len(pres.data or [])} rows found.")
    except Exception as e:
        print(f"Error checking DB: {e}")

if __name__ == "__main__":
    check_db()
