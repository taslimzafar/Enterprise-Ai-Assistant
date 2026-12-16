"""Vercel runtime. Production uses Neon, previews use disposable SQLite."""
import asyncio
import os
import secrets
import tempfile
from sqlalchemy import text
from sqlalchemy.engine import make_url

raw_url = os.getenv('DATABASE_URL_UNPOOLED') or os.getenv('DATABASE_URL')
if not raw_url and os.getenv('VERCEL_ENV') == 'production':
    raise RuntimeError('Connect Neon before deploying to production')

os.environ.update(REDIS_ENABLED='false', EMBEDDING_PROVIDER='local',
                  EMBEDDING_MODEL='local-hash', MAX_UPLOAD_SIZE_MB='4',
                  STORAGE_PATH='/tmp/assistant', LLM_PROVIDER='local', LLM_MODEL='extractive')
if raw_url:
    url = make_url(raw_url).set(drivername='postgresql+asyncpg', query={'ssl': 'verify-full'})
    os.environ.update(DATABASE_URL=url.render_as_string(hide_password=False),
                      ENVIRONMENT='production', JWT_SECRET=secrets.token_urlsafe(48))
else:
    folder = tempfile.mkdtemp(prefix='assistant-')
    os.environ.update(DATABASE_URL=f'sqlite+aiosqlite:///{folder}/demo.db',
                      STORAGE_PATH=folder, ENVIRONMENT='demo', JWT_SECRET=secrets.token_urlsafe(48))

from app.db.models import Base
from app.db.database import engine
from app.core.config import settings
from app.services import storage
from app.services.storage.base import StorageBackend


class DatabaseFiles(StorageBackend):
    async def save(self, key: str, data: bytes) -> str:
        async with engine.begin() as db:
            await db.execute(text('INSERT INTO stored_files (name, body) VALUES (:key, :data)'),
                             {'key': key, 'data': data})
        return key

    async def read(self, key: str) -> bytes:
        async with engine.connect() as db:
            body = await db.scalar(text('SELECT body FROM stored_files WHERE name=:key'), {'key': key})
        if body is None:
            raise FileNotFoundError(key)
        return bytes(body)

    async def exists(self, key: str) -> bool:
        async with engine.connect() as db:
            return bool(await db.scalar(text('SELECT 1 FROM stored_files WHERE name=:key'), {'key': key}))

    async def delete(self, key: str) -> None:
        async with engine.begin() as db:
            await db.execute(text('DELETE FROM stored_files WHERE name=:key'), {'key': key})


if raw_url:
    import ssl
    from sqlalchemy import event

    @event.listens_for(engine.sync_engine, 'do_connect')
    def secure_connect(dialect, conn_rec, args, kwargs):
        kwargs['ssl'] = ssl.create_default_context()

    storage._storage_instance = DatabaseFiles()

from app.main import app

lock = asyncio.Lock()
initialized = False


@app.middleware('http')
async def prepare_workspace(request, call_next):
    global initialized
    if not initialized:
        async with lock:
            if not initialized:
                async with engine.begin() as db:
                    if raw_url:
                        await db.execute(text('SELECT pg_advisory_xact_lock(81723901)'))
                        await db.execute(text('CREATE EXTENSION IF NOT EXISTS vector'))
                        await db.execute(text('CREATE TABLE IF NOT EXISTS stored_files (name TEXT PRIMARY KEY, body BYTEA NOT NULL)'))
                        await db.execute(text('CREATE TABLE IF NOT EXISTS app_secrets (id INT PRIMARY KEY, value TEXT NOT NULL)'))
                        await db.execute(text('INSERT INTO app_secrets VALUES (1, :value) ON CONFLICT DO NOTHING'),
                                         {'value': secrets.token_urlsafe(48)})
                        settings.JWT_SECRET = await db.scalar(text('SELECT value FROM app_secrets WHERE id=1'))
                    await db.run_sync(Base.metadata.create_all)
                initialized = True
    return await call_next(request)
