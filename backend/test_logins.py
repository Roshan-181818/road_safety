import requests

users = [
    ("rahul@bharat.com", "Password123"),
    ("admin@example.com", "password"),
    ("user@example.com", "password"),
    ("roshan@test.com", "Password123")
]

for email, pwd in users:
    r = requests.post("http://localhost:8000/api/auth/login", json={"email": email, "password": pwd})
    if r.status_code == 200:
        print(f"[OK] {email}")
    else:
        print(f"[FAIL] {email}: {r.status_code} - {r.text}")
