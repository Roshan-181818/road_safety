from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.db import get_db
from app.models.base import Report, ReportType, ReportStatus, User
from app.core.auth_utils import get_current_user
from app.utils.ai_task import process_report_ai
import uuid
import os
import json

router = APIRouter()

@router.post("/upload")
async def upload_report(
    background_tasks: BackgroundTasks,
    type: ReportType = Form(...),
    subtype: str = Form(...),
    description: str = Form(...),
    latitude: float = Form(...),
    longitude: float = Form(...),
    violator_vehicle_number: str = Form(None),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Ensure uploads directory exists
    UPLOAD_DIR = "uploads"
    if not os.path.exists(UPLOAD_DIR):
        os.makedirs(UPLOAD_DIR)

    file_ext = file.filename.split(".")[-1].lower()
    
    # Restrict to videos for traffic violation or overspeeding
    is_violation_or_overspeeding = (
        type == ReportType.VIOLATION or 
        "overspeeding" in subtype.lower() or 
        "traffic violation" in subtype.lower()
    )
    
    if is_violation_or_overspeeding and file_ext not in ["mp4", "mov", "avi", "mkv", "webm"]:
        raise HTTPException(status_code=400, detail="Only video evidence is accepted for Traffic Violations and Overspeeding.")

    file_name = f"{uuid.uuid4()}.{file_ext}"
    file_path = os.path.join(UPLOAD_DIR, file_name)
    
    # Actually save the file locally
    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())
    
    media_url = f"/uploads/{file_name}"
    
    new_report = Report(
        user_id=current_user.id,
        type=type,
        subtype=subtype,
        description=description,
        latitude=latitude,
        longitude=longitude,
        media_url=media_url,
        media_type="video" if "mp4" in file_ext else "image",
        status=ReportStatus.PENDING,
        is_emergency=True if type == ReportType.ACCIDENT else False,
        violator_vehicle_number=violator_vehicle_number
    )
    
    db.add(new_report)
    await db.commit()
    await db.refresh(new_report)
    
    # Broadcast alert for accidents
    if type == ReportType.ACCIDENT:
        from app.main import manager
        alert_msg = json.dumps({
            "event": "EMERGENCY_ALERT",
            "type": "ACCIDENT",
            "subtype": subtype,
            "latitude": latitude,
            "longitude": longitude,
            "description": f"ACCIDENT ALERT: {subtype}. Nearby vehicles please assist!"
        })
        await manager.broadcast(alert_msg)
    
    # Process AI in background without Celery (reliable for local)
    background_tasks.add_task(process_report_ai, new_report.id)
    
    return {"status": "Report submitted", "report_id": new_report.id}

@router.get("/stats")
async def get_report_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report))
    reports = result.scalars().all()
    
    total = len(reports)
    verified = len([r for r in reports if r.status == ReportStatus.VERIFIED])
    resolved = len([r for r in reports if r.status == ReportStatus.RESOLVED])
    
    return {
        "total_reports": total,
        "verified_hazards": verified,
        "resolved": resolved,
        "growth": "+12%" # Mocked for now
    }

@router.get("/recent")
async def get_recent_reports(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Report)
        .order_by(Report.created_at.desc())
        .limit(5)
    )
    return result.scalars().all()

@router.get("/map")
async def get_map_reports(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.status != ReportStatus.REJECTED))
    reports = result.scalars().all()
    return reports

@router.get("/my-reports")
async def get_my_reports(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(select(Report).where(Report.user_id == current_user.id))
    return result.scalars().all()

@router.get("/{report_id}")
async def get_report_details(report_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report
