from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, documents, notes
from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models import document  # noqa: F401 - ensures Document table is registered
from app.models.user import User
from app.services.auth_service import get_user_by_email

from app.models import document, note  # noqa: F401 - ensures Document and Note tables are registered

Base.metadata.create_all(bind=engine)


def seed_demo_user() -> None:
    db = SessionLocal()
    try:
        demo_email = "demo@ailearning.com"
        if not get_user_by_email(db, demo_email):
            demo_user = User(
                name="Demo Student",
                email=demo_email,
                hashed_password=hash_password("DemoUser123!"),
                is_active=True,
            )
            db.add(demo_user)
            db.commit()
    finally:
        db.close()


seed_demo_user()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(documents.router, prefix=settings.API_V1_STR)
app.include_router(notes.router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {"message": "AI Learning Platform API is running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}