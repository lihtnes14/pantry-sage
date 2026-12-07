from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.config import settings
from backend.app.database import init_db, CheckpointerManager
from backend.app.auth.routes import router as auth_router
from backend.app.swiggy.routes import router as swiggy_router
from backend.app.agent.routes import router as agent_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: initialize database and checkpointer
    await init_db()
    await CheckpointerManager.get_checkpointer()
    yield
    # Shutdown: clean up resources
    await CheckpointerManager.close()

app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for Multi-User AI Chef with Swiggy Instamart Integration",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for React frontend (comma-separated origins via CORS_ORIGINS env var)
cors_origins = [origin.strip() for origin in settings.CORS_ORIGINS.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(swiggy_router)
app.include_router(agent_router)

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "app": settings.APP_NAME,
        "database": settings.DATABASE_PATH
    }
