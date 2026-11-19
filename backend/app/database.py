import os
from pathlib import Path
from typing import AsyncGenerator
import aiosqlite
from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver
from backend.app.config import settings

# Ensure data directory exists
os.makedirs(os.path.dirname(settings.DATABASE_PATH), exist_ok=True)
os.makedirs(os.path.dirname(settings.CHECKPOINT_DB_PATH), exist_ok=True)

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    hashed_password TEXT NOT NULL,
    full_name TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS swiggy_tokens (
    user_id TEXT PRIMARY KEY,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at INTEGER,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS agent_sessions (
    session_id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    query TEXT NOT NULL,
    address_id TEXT,
    status TEXT DEFAULT 'STARTING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
"""

async def get_db() -> AsyncGenerator[aiosqlite.Connection, None]:
    """Dependency for FastAPI endpoints to get a database connection."""
    async with aiosqlite.connect(settings.DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        await db.execute("PRAGMA foreign_keys = ON;")
        yield db

async def init_db():
    """Initialize database tables."""
    async with aiosqlite.connect(settings.DATABASE_PATH) as db:
        await db.execute("PRAGMA foreign_keys = ON;")
        await db.executescript(SCHEMA_SQL)
        await db.commit()

class CheckpointerManager:
    """Manages AsyncSqliteSaver context lifecycle for LangGraph."""
    _saver_cm = None
    _saver = None

    @classmethod
    async def get_checkpointer(cls) -> AsyncSqliteSaver:
        if cls._saver is None:
            cls._saver_cm = AsyncSqliteSaver.from_conn_string(settings.CHECKPOINT_DB_PATH)
            cls._saver = await cls._saver_cm.__aenter__()
            # Setup tables if needed
            if hasattr(cls._saver, "setup"):
                await cls._saver.setup()
        return cls._saver

    @classmethod
    async def close(cls):
        if cls._saver_cm is not None:
            await cls._saver_cm.__aexit__(None, None, None)
            cls._saver = None
            cls._saver_cm = None
