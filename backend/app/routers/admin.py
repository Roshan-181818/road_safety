from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.db import get_db
from app.models.base import Report, ReportStatus, User, UserRole, ReportType
from app.core.auth_utils import get_current_user

router = APIRouter()

async def admin_required(current_user: User = Depends(get_current_user)):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Admin privileges required"
        )
    return current_user

@router.get("/reports/pending")
async def get_pending_reports(
    db: AsyncSession = Depends(get_db), 
    admin: User = Depends(admin_required)
):
    result = await db.execute(
        select(Report).where(Report.status.in_([ReportStatus.PENDING, ReportStatus.VERIFIED]))
    )
    return result.scalars().all()

@router.post("/moderate/{report_id}")
async def moderate_report(
    report_id: int, 
    status: ReportStatus, 
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(admin_required)
):
    result = await db.execute(select(Report).where(Report.id == report_id))
    report = result.scalar_one_or_none()
    
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
        
    old_status = report.status
    report.status = status
    
    # If newly verified or resolved, reward the reporter
    if status in [ReportStatus.VERIFIED, ReportStatus.RESOLVED]:
        # Only reward if it hasn't been rewarded before (was PENDING)
        if old_status == ReportStatus.PENDING:
            reporter_result = await db.execute(select(User).where(User.id == report.user_id))
            reporter = reporter_result.scalar_one_or_none()
            
            if reporter:
                # Ensure points_reward is set correctly if not already (e.g. if AI didn't run yet)
                if report.type == ReportType.ACCIDENT:
                    report.points_reward = 200
                else:
                    report.points_reward = 50
                
                # Ensure cash bounty is set for violations
                if report.type in [ReportType.VIOLATION, ReportType.THEFT, ReportType.HARASSMENT] and report.cash_reward == 0:
                    import random
                    report.cash_reward = float(random.randint(150, 600))
                
                reporter.points += report.points_reward
                reporter.cash_balance += report.cash_reward
                print(f"Admin Moderation: Awarded {report.points_reward} pts and ₹{report.cash_reward} to {reporter.full_name}")

    # If resolved and is a violation, apply a fine to the violator
    if status == ReportStatus.RESOLVED and report.type == ReportType.VIOLATION and report.violator_vehicle_number:
        violator_result = await db.execute(
            select(User).where(User.vehicle_number == report.violator_vehicle_number)
        )
        violator = violator_result.scalar_one_or_none()
        if violator:
            # Deduct points as a fine
            violator.points -= 100 
            # Or we could have a more complex fine system
            
    await db.commit()
    return {"status": "updated", "report_id": report_id, "new_status": status}
