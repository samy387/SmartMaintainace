import requests
import os

# Check file
csv_file = '01-04T184148_000_mode1.csv'
if not os.path.exists(csv_file):
    print("Error: CSV file not found!")
else:
    print("CSV found, size:", os.path.getsize(csv_file))

# Test POST
url = "http://127.0.0.1:8000/process_data"
try:
    with open(csv_file, 'rb') as f:
        files = {'file': f}
        print("Sending POST...")
        response = requests.post(url, files=files, timeout=30)
        print("Status Code:", response.status_code)
        print("Response Text:", repr(response.text[:500]))  # أول 500 char
        if response.status_code == 200:
            print("Process Data Response:", response.json())
        else:
            print("Error Detail:", response.text)
except Exception as e:
    print("Request Exception:", str(e))

# Test GET (اللي اشتغل عندك)
url2 = "http://127.0.0.1:8000/get_predictions/01-04T184148_000_mode1.csv"
try:
    print("Sending GET...")
    response2 = requests.get(url2, timeout=30)
    print("Predictions Status Code:", response2.status_code)
    if response2.status_code == 200:
        print("Predictions Response length:", len(response2.json()['data']))  # عدد rows
    else:
        print("Predictions Error:", response2.text)
except Exception as e:
    print("GET Exception:", str(e))