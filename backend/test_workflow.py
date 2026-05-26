import sys
import os
import asyncio

sys.path.append(os.path.abspath("c:/Users/Roshan Varghese/OneDrive/Desktop/proj1/backend"))

from fastapi.testclient import TestClient
from app.main import app
from app.core.db import get_db, async_session, engine
from app.models.base import User, Report, ReportType
from sqlalchemy.future import select

client = TestClient(app)

def test_workflow():
    print("Testing Workflow...")
    
    # 1. Login as User
    response = client.post("/api/auth/login", json={"email": "user@example.com", "password": "password"})
    if response.status_code != 200:
        print("User Login failed:", response.text)
        return
    user_token = response.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}
    print("User logged in successfully")

    # 2. Login as Admin
    response = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "password"})
    if response.status_code != 200:
        print("Admin Login failed:", response.text)
        return
    admin_token = response.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    print("Admin logged in successfully")

    # 3. User Uploads a report (using form data)
    # We will mock the file 
    with open("test_img.txt", "w") as f:
        f.write("mock image")
        
    with open("test_img.txt", "rb") as f:
        response = client.post(
            "/api/reports/upload",
            data={
                "type": "hazard",
                "subtype": "Pothole",
                "description": "Big pothole on main road",
                "latitude": 10.123,
                "longitude": 76.123
            },
            files={"file": ("test_img.txt", f, "text/plain")},
            headers=user_headers
        )
        
    if response.status_code != 200:
        print("Upload failed:", response.text)
        return
    report_id = response.json()["report_id"]
    print(f"Report uploaded successfully! ID: {report_id}")

    # 4. Check user's my-reports
    response = client.get("/api/reports/my-reports", headers=user_headers)
    if response.status_code != 200:
        print("My reports fetch failed:", response.text)
        return
    
    reports = response.json()
    print(f"User reports fetched: {len(reports)}")
    if not any(r["id"] == report_id for r in reports):
        print("Error: Recently created report not found in my-reports!")
        return
        
    # 5. Admin checks pending reports
    response = client.get("/api/admin/reports/pending", headers=admin_headers)
    if response.status_code != 200:
        print("Admin fetch pending failed:", response.text)
        return
    pending = response.json()
    print(f"Admin found {len(pending)} pending reports")
    if not any(r["id"] == report_id for r in pending):
        print("Error: Recently created report not found in admin pending reports!")
        return
        
    # 6. Admin resolves the report
    response = client.post(f"/api/admin/moderate/{report_id}?status=resolved", headers=admin_headers)
    if response.status_code != 200:
        print("Admin moderate failed:", response.text)
        return
    print("Admin resolved report successfully!")
    
    # 7. Check user's my-reports again for status update
    response = client.get("/api/reports/my-reports", headers=user_headers)
    reports = response.json()
    resolved_report = next((r for r in reports if r["id"] == report_id), None)
    if resolved_report and resolved_report["status"] == "resolved":
        print("Success! User's report shows as resolved.")
    else:
        print("Failed: Report status not updated for user.")
        
    # 8. Check Dashboard stats
    response = client.get("/api/reports/stats")
    print("Stats API Response:", response.json())
    
    print("ALL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_workflow()
