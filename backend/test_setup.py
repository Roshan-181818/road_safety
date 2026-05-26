import asyncio
import sys
import os

# Set up paths so we can import backend code
sys.path.append(os.path.abspath("c:/Users/Roshan Varghese/OneDrive/Desktop/proj1/backend"))

from app.core.db import get_db, async_session, engine, Base
from app.models.base import User, UserRole, Report, ReportType, EmergencyVehicle, TrafficSignal
from app.core.auth_utils import get_password_hash
from sqlalchemy.future import select

async def main():
    async with async_session() as db:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        # Create user
        result = await db.execute(select(User).where(User.email == "admin@example.com"))
        admin = result.scalar_one_or_none()
        if not admin:
            admin = User(
                full_name="Admin Admin",
                email="admin@example.com",
                hashed_password=get_password_hash("password"),
                role=UserRole.ADMIN,
                vehicle_number="KL-07-ADMIN-1"
            )
            db.add(admin)

        result = await db.execute(select(User).where(User.email == "user@example.com"))
        user = result.scalar_one_or_none()
        if not user:
            user = User(
                full_name="User User",
                email="user@example.com",
                hashed_password=get_password_hash("password"),
                role=UserRole.USER,
                vehicle_number="KL-01-AB-1234"
            )
            db.add(user)

        # Seed Emergency Vehicles
        ev_check = await db.execute(select(EmergencyVehicle).limit(1))
        if not ev_check.scalar_one_or_none():
            db.add(EmergencyVehicle(call_sign="AMB-042", type="ambulance", lat=10.854, lng=76.268, destination="KIMS Hospital", status="active", speed=82))
            db.add(EmergencyVehicle(call_sign="FIRE-017", type="fire", lat=10.849, lng=76.279, destination="Sector 4", status="active", speed=67))
            print("Emergency vehicles seeded.")

        # Seed Traffic Signals
        ts_check = await db.execute(select(TrafficSignal).limit(1))
        if not ts_check.scalar_one_or_none():
            db.add(TrafficSignal(intersection_name="Westhill Junction", lat=10.855, lng=76.271, state="green"))
            db.add(TrafficSignal(intersection_name="Mavoor Road Cross", lat=10.851, lng=76.275, state="red"))
            db.add(TrafficSignal(intersection_name="Medical College Rd", lat=10.858, lng=76.265, state="green"))
            print("Traffic signals seeded.")

        await db.commit()

        print("Users populated.")

if __name__ == "__main__":
    asyncio.run(main())
