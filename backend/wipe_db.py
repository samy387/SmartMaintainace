import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not supabase_url or not supabase_key:
    print("Error: Supabase credentials missing in .env")
    exit(1)

supabase: Client = create_client(supabase_url, supabase_key)

def wipe_data():
    print("--- BRINGING SYSTEM TO CLEAN STATE ---")
    
    # 1. Wipe Predictions
    print("Wiping 'predictions' table...")
    try:
        # Supabase delete needs a filter to be safe or allowed
        res = supabase.table('predictions').delete().neq('system_id', 'NON_EXISTENT_ID').execute()
        print(f"Cleared {len(res.data or [])} prediction records.")
    except Exception as e:
        print(f"Error wiping predictions: {e}")

    # 2. Wipe Reports
    print("Wiping 'reports' table...")
    try:
        res = supabase.table('reports').delete().neq('system_id', 'NON_EXISTENT_ID').execute()
        print(f"Cleared {len(res.data or [])} report records.")
    except Exception as e:
        print(f"Error wiping reports: {e}")

    print("--- SYSTEM WIPE COMPLETE ---")

if __name__ == "__main__":
    wipe_data()
