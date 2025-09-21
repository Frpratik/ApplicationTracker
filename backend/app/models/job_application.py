from sqlalchemy import Column, Integer, String, Date, Text, ForeignKey, Enum, DateTime
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base
import enum
from .resume import Resume

# Define Status Enum
class Status(enum.Enum):
    Applied = "Applied"
    Interview = "Interview"
    Rejected = "Rejected"
    Offer = "Offer"

class JobApplication(Base):
    __tablename__ = "job_applications"

    id = Column(Integer, primary_key=True, index=True)
    company = Column(String(255), index=True)
    role = Column(String(255))
    platform = Column(String(255))
    date_applied = Column(Date)
    status = Column(Enum(Status), default=Status.Applied, nullable=False)
    notes = Column(Text, nullable=True)
    reminder_date = Column(Date, nullable=True)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=True)
    
    resume = relationship("Resume", back_populates="applications")
