from app.database import Base, engine
from app import models

try:
    Base.metadata.create_all(bind=engine)
    print("✅ Tables created successfully!")
except Exception as e:
    print("❌ Error creating tables:", e)
