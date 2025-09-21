from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List
from pathlib import Path
import shutil
import os
from app.database import get_db
from app.models.job_application import Resume
from app.schemas.resume import ResumeCreate, ResumeUpdate, ResumeResponse

router = APIRouter(prefix="/resumes", tags=["resumes"])

# Directory for storing uploaded resumes
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

@router.post("/", response_model=ResumeResponse)
async def create_resume(version_name: str = Form(...), file: UploadFile = File(...), db: Session = Depends(get_db)):
    print("Received data:", {"version_name": version_name, "file": file.filename})
    
    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    # Generate unique file name
    file_path = UPLOAD_DIR / f"resume_{version_name}_{file.filename}"
    counter = 1
    while file_path.exists():
        file_path = UPLOAD_DIR / f"resume_{version_name}_{counter}_{file.filename}"
        counter += 1

    # Save file
    with file_path.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Create resume in database
    db_resume = Resume(version_name=version_name, file_path=str(file_path))
    db.add(db_resume)
    db.commit()
    db.refresh(db_resume)
    return db_resume

@router.get("/", response_model=List[ResumeResponse])
async def list_resumes(db: Session = Depends(get_db)):
    return db.query(Resume).all()

@router.get("/{resume_id}", response_model=ResumeResponse)
async def get_resume(resume_id: int, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return resume

@router.put("/{resume_id}", response_model=ResumeResponse)
async def update_resume(resume_id: int, version_name: str = Form(...), file: UploadFile = File(None), db: Session = Depends(get_db)):
    print("Received data:", {"resume_id": resume_id, "version_name": version_name, "file": file.filename if file else None})
    
    db_resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not db_resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    # Update version_name
    db_resume.version_name = version_name

    # Update file if provided
    if file:
        if not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Delete old file
        if os.path.exists(db_resume.file_path):
            os.remove(db_resume.file_path)

        # Save new file
        file_path = UPLOAD_DIR / f"resume_{version_name}_{file.filename}"
        counter = 1
        while file_path.exists():
            file_path = UPLOAD_DIR / f"resume_{version_name}_{counter}_{file.filename}"
            counter += 1

        with file_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        db_resume.file_path = str(file_path)

    db.commit()
    db.refresh(db_resume)
    return db_resume

@router.delete("/{resume_id}")
async def delete_resume(resume_id: int, db: Session = Depends(get_db)):
    resume = db.query(Resume).filter(Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    
    # Check if resume is used by any applications
    if resume.applications:
        raise HTTPException(status_code=400, detail="Cannot delete resume used by applications")
    
    # Delete file
    if os.path.exists(resume.file_path):
        os.remove(resume.file_path)
    
    db.delete(resume)
    db.commit()
    return {"message": "Resume deleted"}