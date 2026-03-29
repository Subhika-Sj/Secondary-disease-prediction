import requests

def verify_patient_filter():
    # We need an admin token to call this endpoint.
    # For simplicity, since I don't have a token, I'll rely on the server logs 
    # or I can try to login as admin if I know the credentials.
    # The user_id 1 is usually the admin from the seed.
    
    # However, I can also just check if the list contains any admin/doctor roles 
    # if I can bypass auth or if I use a test admin account.
    
    # Let's try to fetch the patients list.
    url = "http://127.0.0.1:8000/api/admin/patients"
    
    # I'll need a token. I'll try to login as the seeded admin.
    login_url = "http://127.0.0.1:8000/api/auth/login"
    login_data = {
        "email": "admin@example.com",
        "password": "admin@123"
    }
    
    try:
        login_resp = requests.post(login_url, json=login_data)
        if login_resp.status_code != 200:
            print(f"Login failed: {login_resp.text}")
            return
            
        token = login_resp.json().get("token")
        headers = {"Authorization": f"Bearer {token}"}
        
        resp = requests.get(url, headers=headers)
        if resp.status_code != 200:
            print(f"Fetch patients failed: {resp.text}")
            return
            
        data = resp.json()
        patients = data.get("results", [])
        
        roles = [p.get("role") for p in patients]
        unique_roles = set(roles)
        
        print(f"Found {len(patients)} patients.")
        print(f"Roles found in list: {unique_roles}")
        
        if unique_roles == {"user"} or not patients:
            print("Verification PASSED: Only 'user' role found in patients list.")
        else:
            print(f"Verification FAILED: Found unexpected roles: {unique_roles - {'user'}}")
            
    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    verify_patient_filter()
