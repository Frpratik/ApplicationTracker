from pydantic import BaseModel, validator
from datetime import date
from typing import Optional

class JobApplicationCreate(BaseModel):
    company: str
    role: str
    platform: str
    date_applied: date
    status: str
    notes: Optional[str] = None
    reminder_date: Optional[date] = None
    resume_id: Optional[int] = None

    @validator("status")
    def validate_status(cls, value):
        valid_statuses = ["Applied", "Interview", "Rejected", "Offer"]
        if value not in valid_statuses:
            raise ValueError(f"Status must be one of {valid_statuses}")
        return value

class JobApplicationUpdate(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    platform: Optional[str] = None
    date_applied: Optional[date] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    reminder_date: Optional[date] = None
    resume_id: Optional[int] = None

    @validator("status", allow_reuse=True)
    def validate_status(cls, value):
        if value is None:
            return value
        valid_statuses = ["Applied", "Interview", "Rejected", "Offer"]
        if value not in valid_statuses:
            raise ValueError(f"Status must be one of {valid_statuses}")
        return value

class JobApplicationResponse(BaseModel):
    id: int
    company: str
    role: str
    platform: str
    date_applied: date
    status: str
    notes: Optional[str] = None
    reminder_date: Optional[date] = None
    resume_id: Optional[int] = None

    class Config:
        from_attributes = True