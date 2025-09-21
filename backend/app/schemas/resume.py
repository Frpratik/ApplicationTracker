from pydantic import BaseModel, constr
from datetime import datetime
from typing import Optional

class ResumeCreate(BaseModel):
    version_name: str

class ResumeUpdate(BaseModel):
    version_name: str

class ResumeResponse(BaseModel):
    id: int
    version_name: str
    file_path: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True