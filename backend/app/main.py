from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api import assessment, auth, competencies, dashboard, profile, recommendations, skill_gap
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.services.embeddings import get_semantic_engine
from app.services.seed_data import seed_database

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.is_postgres:
        with engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="SkillAI – AI Skill Intelligence Platform API",
    description=(
        "AI-Powered Skill Intelligence and Personalized Learning Recommendation Module "
        "for India's Official Statistical System (MoSPI / NSSO / NSSTA)."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(competencies.router)
app.include_router(assessment.router)
app.include_router(skill_gap.router)
app.include_router(recommendations.router)
app.include_router(dashboard.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    engine_info = get_semantic_engine()
    return {
        "status": "healthy",
        "module": "SkillAI - AI Skill Intelligence Module",
        "database_dialect": engine.dialect.name,
        "embedding_backend": engine_info.backend_name,
        "llm_configured": bool(settings.LLM_API_KEY and settings.LLM_PROVIDER.lower() != "none"),
    }
