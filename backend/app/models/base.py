from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Boolean, Enum as SQLEnum
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime
import enum

Base = declarative_base()

class UserRole(str, enum.Enum):
    USER = "user"
    ADMIN = "admin"
    MODERATOR = "moderator"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=True) # None for Google users
    google_id = Column(String, nullable=True)
    role = Column(SQLEnum(UserRole), default=UserRole.USER)
    profile_pic = Column(String, nullable=True)
    points = Column(Integer, default=0)
    cash_balance = Column(Float, default=0.0) # For rewards from violations/theft/etc
    village = Column(String, default="Kerala") # District/Sub-district
    vehicle_number = Column(String, nullable=True) # Used for fining
    created_at = Column(DateTime, default=datetime.utcnow)
    
    reports = relationship("Report", back_populates="reporter")
    badges = relationship("Badge", back_populates="user")

class ReportType(str, enum.Enum):
    HAZARD = "hazard"
    VIOLATION = "violation"
    ACCIDENT = "accident"
    THEFT = "theft"
    HARASSMENT = "harassment"

class ReportStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    RESOLVED = "resolved"
    REJECTED = "rejected"

class Report(Base):
    __tablename__ = "reports"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    type = Column(SQLEnum(ReportType))
    subtype = Column(String) 
    description = Column(String)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    media_url = Column(String) 
    media_type = Column(String) 
    status = Column(SQLEnum(ReportStatus), default=ReportStatus.PENDING)
    ai_hazard_score = Column(Float, default=0.0) 
    ai_metadata = Column(String, nullable=True) 
    cash_reward = Column(Float, default=0.0) # Bounties for violations/crimes
    points_reward = Column(Integer, default=50)
    is_emergency = Column(Boolean, default=False) # True for accidents
    violator_vehicle_number = Column(String, nullable=True) # Used for assigning fines
    created_at = Column(DateTime, default=datetime.utcnow)

    reporter = relationship("User", back_populates="reports")

class Badge(Base):
    __tablename__ = "badges"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    badge_name = Column(String)
    icon_url = Column(String)
    awarded_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="badges")

class EmergencyVehicle(Base):
    __tablename__ = "emergency_vehicles"
    id = Column(Integer, primary_key=True, index=True)
    call_sign = Column(String, unique=True)
    type = Column(String) # ambulance, fire, police
    lat = Column(Float)
    lng = Column(Float)
    destination = Column(String)
    status = Column(String, default="active") # active, standby, arrived
    heading = Column(Float, default=0.0)
    speed = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

class TrafficSignal(Base):
    __tablename__ = "traffic_signals"
    id = Column(Integer, primary_key=True, index=True)
    intersection_name = Column(String)
    lat = Column(Float)
    lng = Column(Float)
    state = Column(String, default="green") # green, red, yellow, priority
    is_priority = Column(Boolean, default=False)

