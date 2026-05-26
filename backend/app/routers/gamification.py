from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import desc
from sqlalchemy.orm import selectinload
from app.core.db import get_db
from app.models.base import User, Badge
from app.core.auth_utils import get_current_user
from typing import List

router = APIRouter()

@router.get("/leaderboard")
async def get_leaderboard(village: str = None, db: AsyncSession = Depends(get_db)):
    query = select(User).options(selectinload(User.badges)).order_by(desc(User.points)).limit(10)
    if village:
        query = query.where(User.village == village)
    
    result = await db.execute(query)
    users = result.scalars().all()
    return [{
        "rank": i+1,
        "full_name": u.full_name,
        "points": u.points,
        "village": u.village,
        "badges": [b.badge_name for b in u.badges]
    } for i, u in enumerate(users)]

@router.get("/profile/me")
async def get_my_achievements(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Refresh to get badges
    result = await db.execute(select(User).options(selectinload(User.badges)).where(User.id == current_user.id))
    user = result.scalar_one_or_none()
    
    return {
        "full_name": user.full_name,
        "points": user.points,
        "village": user.village,
        "badges": user.badges,
        "role": user.role
    }

@router.get("/profile/{user_id}")
async def get_user_achievements(user_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).options(selectinload(User.badges)).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "full_name": user.full_name,
        "points": user.points,
        "village": user.village,
        "badges": user.badges
    }

class PurchaseRequest(BaseModel):
    item_id: int
    points_required: int

@router.post("/purchase")
async def purchase_voucher(
    data: PurchaseRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Fetch user for modification
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()
    
    if user.points < data.points_required:
        raise HTTPException(status_code=400, detail="Insufficient Karma Points")
        
    user.points -= data.points_required
    await db.commit()
    
    # Generate random voucher code
    import random
    import string
    voucher = "".join(random.choices(string.ascii_uppercase + string.digits, k=8))
    
    return {
        "status": "Success",
        "voucher_code": f"KL-{voucher}",
        "remaining_points": user.points
    }

@router.post("/award")
async def award_points(
    payload: dict,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    points = payload.get("points", 0)
    reason = payload.get("reason", "Activity")
    
    # Fetch user for modification
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one_or_none()
    
    user.points += points
    await db.commit()
    
    return {"status": "Points awarded", "total_points": user.points}
