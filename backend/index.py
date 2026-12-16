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


from fastapi import Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from app.api.dependencies import get_db, get_current_active_user
from app.db.models.conversation import Conversation
from app.db.models.membership import Membership
from app.db.models.message import Message, MessageRole, MessageStatus


class DeviceAnswer(BaseModel):
    answer: str = Field(min_length=1, max_length=4000)


@app.post('/api/v1/device-answers/{message_id}')
async def save_device_answer(message_id: str, org_id: str, payload: DeviceAnswer,
                             db=Depends(get_db), user=Depends(get_current_active_user)):
    # Preserve the original sources and distinguish client-generated text.
    query = (select(Message).join(Conversation, Conversation.id == Message.conversation_id)
             .join(Membership, Membership.organization_id == Conversation.organization_id)
             .where(Conversation.user_id == user.id, Conversation.organization_id == org_id,
                    Membership.user_id == user.id, Message.id == message_id,
                    Message.role == MessageRole.ASSISTANT, Message.status == MessageStatus.COMPLETED)
             .with_for_update(of=Message))
    message = await db.scalar(query)
    if message is None:
        raise HTTPException(404, 'Message unavailable')
    if '[On-device AI]' in message.content:
        raise HTTPException(409, 'Already saved')
    message.content += '\n\n[On-device AI]\n' + payload.answer.strip()
    await db.commit()
    return {'saved': True}
