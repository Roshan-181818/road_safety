import asyncio
import random
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.base import Report, ReportStatus, User, ReportType
from app.core.db import async_session
import json

async def process_report_ai(report_id: int, manager=None):
    """
    Simulates AI processing (YOLO) and updates the report status.
    Also handles reward distribution.
    """
    print(f"Starting AI processing for report {report_id}")
    await asyncio.sleep(5) # Simulate processing time
    
    hazard_score = round(random.uniform(0.6, 0.99), 2)
    
    async with async_session() as session:
        result = await session.execute(select(Report).where(Report.id == report_id))
        report = result.scalar_one_or_none()
        
        if not report:
            return
            
        old_status = report.status
        report.ai_hazard_score = hazard_score
        report.status = ReportStatus.VERIFIED
        report.ai_metadata = json.dumps({"detected_objects": ["road-hazard" if report.type == ReportType.HAZARD else "traffic-violation"]})
        
        # Award Points/Cash based on type ONLY IF it was PENDING (not already moderated by admin)
        if old_status == ReportStatus.PENDING:
            user_result = await session.execute(select(User).where(User.id == report.user_id))
            user = user_result.scalar_one_or_none()
            
            if user:
                # Base Reward Points
                reward_points = 50
                if report.type == ReportType.ACCIDENT: reward_points = 200
                elif report.type == ReportType.HAZARD: reward_points = 50
                
                user.points += reward_points
                report.points_reward = reward_points

                # Cash Bounty for high-risk reporting
                if report.type in [ReportType.VIOLATION, ReportType.THEFT, ReportType.HARASSMENT]:
                    cash_bounty = random.randint(150, 600)
                    report.cash_reward = float(cash_bounty)
                    user.cash_balance += cash_bounty
                    print(f"AI Task: Awarded ₹{cash_bounty} Bounty to {user.full_name}")
                
                await session.commit()
            else:
                await session.commit()
        else:
            await session.commit()
    
    print(f"AI Processing complete for report {report_id}. User rewarded.")
    
    if manager:
        # Broadcast the update
        await manager.broadcast(json.dumps({
            "event": "REPORT_VERIFIED",
            "report_id": report_id,
            "type": report.type.value if report else "unknown"
        }))
