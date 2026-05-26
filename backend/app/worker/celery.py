from celery import Celery
from app.core.config import settings
import time
import random

celery = Celery(
    "tasks",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL
)

@celery.task(name="detect_hazard")
def detect_hazard(report_id: int, media_url: str):
    print(f"Starting AI detection for report {report_id} at {media_url}")
    # Simulate YOLO processing time
    time.sleep(5)
    
    # Mock detection result
    hazard_score = round(random.uniform(0.6, 0.99), 2)
    detected_objects = ["pot-hole", "missing-signage"]
    
    print(f"AI Detection Complete for report {report_id}: Score {hazard_score}")
    
    # In a real app, this would update the database using a synchronous session
    # or trigger a webhook back to the API.
    return {
        "report_id": report_id,
        "score": hazard_score,
        "objects": detected_objects,
        "status": "verified"
    }
