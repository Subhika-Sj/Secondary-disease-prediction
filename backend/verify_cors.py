import requests

def check_cors():
    url = "http://127.0.0.1:8000/api/auth/login"
    headers = {
        "Origin": "http://localhost:5173",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type",
    }
    
    try:
        # Preflight request
        response = requests.options(url, headers=headers)
        print(f"Status Code: {response.status_code}")
        print(f"Access-Control-Allow-Origin: {response.headers.get('Access-Control-Allow-Origin')}")
        print(f"Access-Control-Allow-Methods: {response.headers.get('Access-Control-Allow-Methods')}")
        print(f"Access-Control-Allow-Headers: {response.headers.get('Access-Control-Allow-Headers')}")
        
        if response.headers.get('Access-Control-Allow-Origin') == "http://localhost:5173":
            print("CORS verification PASSED")
        else:
            print("CORS verification FAILED")
            
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    check_cors()
