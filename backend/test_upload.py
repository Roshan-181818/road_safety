import requests
import json

# 1. Login to get token
login_data = {"email": "roshan@test.com", "password": "Password123"}
r_login = requests.post("http://localhost:8000/api/auth/login", json=login_data)
if r_login.status_code != 200:
    print("Login failed:", r_login.text)
    exit(1)

token = r_login.json()["access_token"]
print("Got token:", token[:10], "...")

# 2. Upload file
files = {
    'file': ('test.jpg', b'dummy_content', 'image/jpeg')
}
data = {
    'type': 'hazard',
    'subtype': 'test_hazard',
    'description': 'test uploading',
    'latitude': 10.0,
    'longitude': 76.0,
    'violator_vehicle_number': '',
}

r_upload = requests.post(
    "http://localhost:8000/api/reports/upload", 
    data=data,
    files=files,
    headers={"Authorization": f"Bearer {token}"}
)

print("Upload status:", r_upload.status_code)
print("Upload response:", r_upload.text)
