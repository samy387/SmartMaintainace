import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

def check_columns():
    try:
        # Try to get one row and see the keys
        res = supabase.table('reports').select('*').limit(1).execute()
        if res.data:
            print(f"Columns in reports: {list(res.data[0].keys())}")
        else:
            print("No reports found, cannot detect columns from data.")
            # Try to get from information_schema if permissions allow? 
            # Probably not via PostgREST.
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    check_columns()
