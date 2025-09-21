from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.database import get_db
from app.models.job_application import JobApplication, Resume
from app.schemas.job_application import JobApplicationCreate, JobApplicationUpdate, JobApplicationResponse

router = APIRouter(prefix="/applications", tags=["applications"])

@router.post("/", response_model=JobApplicationResponse)
async def create_application(application: JobApplicationCreate, db: Session = Depends(get_db)):
    print("Received data:", application.dict())
    
    # Validate resume_id if provided
    if application.resume_id:
        resume = db.query(Resume).filter(Resume.id == application.resume_id).first()
        if not resume:
            raise HTTPException(status_code=400, detail=f"Resume with id {application.resume_id} not found")

    db_application = JobApplication(**application.dict())
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application

@router.get("/", response_model=List[JobApplicationResponse])
async def list_applications(
    db: Session = Depends(get_db),
    company: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    date: Optional[date] = Query(None)
):
    query = db.query(JobApplication)
    if company:
        query = query.filter(JobApplication.company.ilike(f"%{company}%"))
    if status:
        query = query.filter(JobApplication.status == status)
    if date:
        query = query.filter(JobApplication.date_applied == date)
    return query.all()

@router.put("/{application_id}", response_model=JobApplicationResponse)
async def update_application(application_id: int, application: JobApplicationUpdate, db: Session = Depends(get_db)):
    print("Received data:", application.dict(exclude_unset=True))
    
    db_application = db.query(JobApplication).filter(JobApplication.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Validate resume_id if provided
    if application.resume_id is not None:
        resume = db.query(Resume).filter(Resume.id == application.resume_id).first()
        if not resume:
            raise HTTPException(status_code=400, detail=f"Resume with id {application.resume_id} not found")

    for key, value in application.dict(exclude_unset=True).items():
        setattr(db_application, key, value)
    db.commit()
    db.refresh(db_application)
    return db_application

@router.delete("/{application_id}")
async def delete_application(application_id: int, db: Session = Depends(get_db)):
    db_application = db.query(JobApplication).filter(JobApplication.id == application_id).first()
    if not db_application:
        raise HTTPException(status_code=404, detail="Application not found")
    db.delete(db_application)
    db.commit()
    return {"message": "Application deleted"}