from fastapi import FastAPI
from app.routes import applications,resumes
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Job Application Tracker", version="1.0.0")

# Include routes
app.include_router(applications.router)
app.include_router(resumes.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
