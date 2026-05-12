import subprocess
import time
import urllib.request
import urllib.error
import json
import sys

def run_tests():
    print("Starting Flask application process...")
    # Start Flask app using python
    process = subprocess.Popen([sys.executable, "application.py"], 
                               stdout=subprocess.PIPE, 
                               stderr=subprocess.PIPE,
                               text=True)
    
    # Wait for the server to start up
    print("Waiting 3 seconds for server to start...")
    time.sleep(3)
    
    base_url = "http://127.0.0.1:5000"
    
    try:
        # Test 1: GET /api/status
        print("\nTest 1: GET /api/status")
        req = urllib.request.Request(f"{base_url}/api/status")
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            print("Response:", json.dumps(data, indent=2))
            assert data["status"] == "healthy", "API is not healthy"
            assert "db_type" in data, "db_type missing"
            
        # Test 2: GET /api/users
        print("\nTest 2: GET /api/users")
        req = urllib.request.Request(f"{base_url}/api/users")
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            print(f"Response: Found {len(data)} user profiles.")
            assert len(data) > 0, "No profiles returned"
            
        # Test 3: POST /api/predict
        print("\nTest 3: POST /api/predict")
        post_data = json.dumps({
            "Name": "Test User",
            "Budget": "5000",
            "mobile": "1234567890",
            "Hobbies": "Music, Coding, Gaming",
            "Is_Vegetarian": "True",
            "latitude": "23.2599",
            "longitude": "77.4126"
        }).encode('utf-8')
        
        req = urllib.request.Request(
            f"{base_url}/api/predict",
            data=post_data,
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            print(f"Response: Created User ID: {data.get('user_id')}")
            print(f"Matches count: {len(data.get('matches', []))}")
            for m in data.get('matches', [])[:3]:
                print(f" - {m['Name']}: {m['Matching']} match, {m['Distance']:.2f} km away")
            assert len(data.get("matches", [])) > 0, "Matches list is empty"
            
        print("\n=== ALL BACKEND API TESTS COMPLETED SUCCESSFULLY! ===")
        
    except urllib.error.URLError as e:
        print(f"Connection failed: {e}")
        if hasattr(e, 'read'):
            print("Error details:", e.read().decode('utf-8', errors='ignore'))
        process.terminate()
        sys.exit(1)
    except AssertionError as e:
        print(f"[ERROR] Assertion Failed: {e}")
        process.terminate()
        sys.exit(1)
    except Exception as e:
        print(f"[ERROR] Test encountered an error: {e}")
        process.terminate()
        sys.exit(1)
        
    # Terminate the server process
    print("\nTerminating Flask application process...")
    process.terminate()
    process.wait()
    print("Done!")

if __name__ == "__main__":
    run_tests()
