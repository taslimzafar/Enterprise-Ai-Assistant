"""Vercel entry point. Without a managed DB, provide a disposable search demo."""
import asyncio
import os
import secrets
import tempfile

is_demo = not os.getenv("DATABASE_URL")
if is_demo:
    folder = tempfile.mkdtemp(prefix="assistant-")
    os.environ.update(
        DATABASE_URL=f"sqlite+aiosqlite:///{folder}/demo.db",
        STORAGE_PATH=f"{folder}/uploads", STORAGE_BACKEND="local",
        ENVIRONMENT="demo", REDIS_ENABLED="false",
        JWT_SECRET=secrets.token_urlsafe(48),
        LLM_PROVIDER="local", EMBEDDING_PROVIDER="local",
        LLM_MODEL="extractive", EMBEDDING_MODEL="local-hash",
        MAX_UPLOAD_SIZE_MB="4",
    )
elif not os.getenv("JWT_SECRET"):
    raise RuntimeError("Configure JWT_SECRET with the managed database")

from app.main import app

if is_demo:
    from app.db.models import Base
    from app.db.database import engine

    lock = asyncio.Lock()
    initialized = False

    @app.middleware("http")
    async def initialize_demo(request, call_next):
        global initialized
        if not initialized:
            async with lock:
                if not initialized:
                    async with engine.begin() as connection:
                        await connection.run_sync(Base.metadata.create_all)
                    initialized = True
        return await call_next(request)
