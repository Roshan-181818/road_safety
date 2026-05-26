from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.core.db import get_db
from app.models.base import EmergencyVehicle, TrafficSignal
import json

router = APIRouter()

@router.get("/vehicles")
async def get_active_vehicles(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(EmergencyVehicle).where(EmergencyVehicle.status == "active"))
    return result.scalars().all()

@router.post("/update-location")
async def update_vehicle_location(
    vehicle_id: int, 
    lat: float, 
    lng: float, 
    speed: float, 
    heading: float,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(EmergencyVehicle).where(EmergencyVehicle.id == vehicle_id))
    vehicle = result.scalar_one_or_none()
    
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
        
    vehicle.lat = lat
    vehicle.lng = lng
    vehicle.speed = speed
    vehicle.heading = heading
    
    # Simple green corridor logic: finding nearby signals
    # In a real system, this would use a pathfinding algorithm
    signals_result = await db.execute(select(TrafficSignal))
    signals = signals_result.scalars().all()
    
    for signal in signals:
        # Distance calculation (roughly 500m threshold)
        dist = ((signal.lat - lat)**2 + (signal.lng - lng)**2)**0.5
        if dist < 0.005: # Approx 500m
            if not signal.is_priority:
                signal.state = "priority"
                signal.is_priority = True
                
                # Broadcast green corridor alert
                from app.main import manager
                await manager.broadcast(json.dumps({
                    "event": "GREEN_CORRIDOR",
                    "intersection": signal.intersection_name,
                    "vehicle": vehicle.call_sign,
                    "lat": signal.lat,
                    "lng": signal.lng
                }))
        else:
            if signal.is_priority:
                signal.state = "green"
                signal.is_priority = False

    await db.commit()
    return {"status": "location_updated"}

@router.get("/signals")
async def get_signals(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(TrafficSignal))
    return result.scalars().all()

@router.get("/analytics")
async def get_emergency_analytics(db: AsyncSession = Depends(get_db)):
    # Standard analytics mock
    return {
        "avg_response_time": "4m 32s",
        "green_paths_created": 1247,
        "incident_reduction": "31%",
        "active_fleet_efficiency": "94%"
    }
