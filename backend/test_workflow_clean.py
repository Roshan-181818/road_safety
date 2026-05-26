import sys
import os
import asyncio
import logging

logging.getLogger('sqlalchemy.engine.Engine').setLevel(logging.WARNING)
sys.path.append(os.path.abspath("c:/Users/Roshan Varghese/OneDrive/Desktop/proj1/backend"))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_workflow():
    print("Testing Workflow...")
    
    # Login User
    res = client.post("/api/auth/login", json={"email": "user@example.com", "password": "password"})
    user_token = res.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}
    
    # Login Admin
    res = client.post("/api/auth/login", json={"email": "admin@example.com", "password": "password"})
    admin_token = res.json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    
    # Upload Report
    with open("test_img.txt", "w") as f: f.write("mock image")
    with open("test_img.txt", "rb") as f:
        res = client.post(
            "/api/reports/upload",
            data={"type": "hazard", "subtype": "Pothole", "description": "Big pothole", "latitude": 10.1, "longitude": 76.1},
            files={"file": ("test_img.txt", f, "text/plain")},
            headers=user_headers
        )
    report_id = res.json()["report_id"]
    print(f"Uploaded Report ID: {report_id}")
    
    # Check pending
    res = client.get("/api/admin/reports/pending", headers=admin_headers)
    pending = res.json()
    print(f"Pending count: {len(pending)}")
    pending_ids = [r["id"] for r in pending]
    print(f"Pending IDS: {pending_ids}")
    
    if report_id not in pending_ids:
        print("FAIL: Uploaded report not in pending.")
        return
        
    # Resolve
    res = client.post(f"/api/admin/moderate/{report_id}?status=resolved", headers=admin_headers)
    print("Moderate Response:", res.status_code, res.json())
    
    # Check user reports
    res = client.get("/api/reports/my-reports", headers=user_headers)
    my_reports = res.json()
    my_report = next((r for r in my_reports if r["id"] == report_id), None)
    if not my_report:
        print("FAIL: Report not found in my-reports")
        return
        
    print(f"Report status after admin moderate: {my_report['status']}")
    
    res = client.get("/api/reports/stats")
    print(f"Stats: {res.json()}")
    
    print("ALL DONE")

if __name__ == "__main__":
    test_workflow()
