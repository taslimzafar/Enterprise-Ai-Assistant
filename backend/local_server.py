"""Isolated, loopback-only development server with persistent SQLite storage."""
import os
import asyncio
from pathlib import Path

os.chdir(Path(__file__).parent)
os.environ.update(DATABASE_URL="sqlite+aiosqlite:///./workspace.db",
                  REDIS_ENABLED="false", STORAGE_BACKEND="local",
                  STORAGE_PATH="./storage/local", ENVIRONMENT="local",
                  LLM_PROVIDER="local", EMBEDDING_PROVIDER="local",
                  LLM_MODEL="extractive", EMBEDDING_MODEL="local-hash")

from app.db.models import Base
from app.db.database import engine
from app.main import app
import uvicorn


async def serve():
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)
    await uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=8000)).serve()


if __name__ == "__main__":
    asyncio.run(serve())
