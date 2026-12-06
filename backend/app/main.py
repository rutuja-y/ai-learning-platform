from fastapi import FastAPI

from app.core.config import settings
from app.db.session import Base, engine
from app.models import user  
# noqa: F401 - ensures User model is registered with Base

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
)


@app.get("/")
def root():
    return {"message": "AI Learning Platform API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}