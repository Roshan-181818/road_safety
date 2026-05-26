import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.models.base import Base, User, Report, ReportType, ReportStatus, Badge
from app.core.config import settings
from datetime import datetime

async def seed():
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    async with async_session() as session:
        # Create Demo Users
        from app.core.auth_utils import get_password_hash
        default_pwd = get_password_hash("Password123")
        legacy_pwd = get_password_hash("password")
        
        users = [
            User(full_name="Rahul Krishnan", email="rahul@bharat.com", village="Rāmamangalam", points=12450, cash_balance=150.0, hashed_password=default_pwd),
            User(full_name="Anjali Menon", email="anjali@kochi.com", village="Kochi", points=11200, cash_balance=50.0, hashed_password=default_pwd),
            User(full_name="Sidharth S.", email="sid@trivandrum.com", village="Trivandrum", points=9800, cash_balance=350.5, hashed_password=default_pwd),
            User(full_name="Roshan Varghese", email="roshan@test.com", village="Kochi", points=500, cash_balance=0.0, role="admin", hashed_password=default_pwd),
            User(full_name="Legacy Admin", email="admin@example.com", village="Bharat", points=0, cash_balance=0.0, role="admin", hashed_password=legacy_pwd),
            User(full_name="Legacy User", email="user@example.com", village="Bharat", points=0, cash_balance=0.0, role="user", hashed_password=legacy_pwd)
        ]
        session.add_all(users)
        await session.commit()

        # Create Demo Reports
        reports = [
            Report(
                user_id=1, 
                type=ReportType.HAZARD, 
                subtype="Deep Pothole", 
                description="Dangerous pothole near the village temple",
                latitude=9.9816, 
                longitude=76.5120, 
                status=ReportStatus.VERIFIED,
                ai_hazard_score=0.95
            ),
            Report(
                user_id=2, 
                type=ReportType.ACCIDENT, 
                subtype="Major Collision", 
                description="Collision between truck and car. Emergency services alerted.",
                latitude=10.0159, 
                longitude=76.3419, 
                status=ReportStatus.VERIFIED,
                is_emergency=True,
                ai_hazard_score=0.99
            ),
            Report(
                user_id=3, 
                type=ReportType.VIOLATION, 
                subtype="Rash Driving Bypass", 
                description="Frequent rash driving on Kozhikode Bypass.",
                latitude=11.2588, 
                longitude=75.7804, 
                status=ReportStatus.PENDING,
                cash_reward=250.0,
                ai_hazard_score=0.88
            )
        ]
        session.add_all(reports)
        
        # Add some badges
        badges = [
            Badge(user_id=1, badge_name="Visionary Guardian"),
            Badge(user_id=1, badge_name="Community Hero"),
            Badge(user_id=2, badge_name="Safety Scout")
        ]
        session.add_all(badges)
        
        await session.commit()
    
    print("Database seeded successfully with Bharat demo data!")

if __name__ == "__main__":
    asyncio.run(seed())
