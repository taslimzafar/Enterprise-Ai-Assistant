<p align="center">
  <img src="docs/assets/cover.svg" width="100%" alt="Enterprise AI Assistant — a knowledge workspace built with Next.js, FastAPI and LangGraph" />
</p>

<p align="center">
  <a href="#quickstart"><strong>Quickstart</strong></a> &nbsp; · &nbsp;
  <a href="#architecture"><strong>Architecture</strong></a> &nbsp; · &nbsp;
  <a href="#workspace"><strong>Workspace</strong></a> &nbsp; · &nbsp;
  <a href="#configuration"><strong>Configuration</strong></a> &nbsp; · &nbsp;
  <a href="#tests"><strong>Tests</strong></a>
</p>

**Enterprise AI Assistant** helps teams find answers in their documents, check the source of a claim and review actions before they run. Start with local search on your laptop or connect a model provider for generated answers.

## Architecture

<img src="docs/assets/architecture.svg" width="100%" alt="Next.js chat connects to FastAPI, which checks access and streams responses. LangGraph routes questions to tools and retrieval. Data lives in SQLite locally or PostgreSQL with pgvector." />

When you ask a question, **FastAPI** checks your membership in the selected organization. **LangGraph** routes the request to document search, a tool or a conversational response. The chat streams progress and citations through server-sent events.

| | Local search | Provider-backed assistant |
| --- | --- | --- |
| **Answers** | Matching passages with source references | Generated answers grounded in retrieved passages |
| **Retrieval** | Keyword matches and hashed text vectors | PostgreSQL full-text search and pgvector similarity, combined with reciprocal rank fusion |
| **Setup** | SQLite and local files, no API key | PostgreSQL with pgvector and a configured OpenAI or Gemini account |

## Quickstart

Install **Python 3.11** and **Node.js 22** with npm. Run these commands from the folder where you keep your projects.

```sh
git clone https://github.com/taslimzafar/Enterprise-Ai-Assistant.git
cd Enterprise-Ai-Assistant
```

**Windows · PowerShell**

```powershell
py -3.11 -m venv backend\venv
.\backend\venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm ci --prefix frontend
& ".\Start Local.cmd"
```

After setup, double-click [Start Local.cmd](Start%20Local.cmd) in the project folder to relaunch both services.

<details>
<summary><strong>macOS and Linux</strong></summary>

```sh
python3.11 -m venv backend/venv
backend/venv/bin/python -m pip install -r backend/requirements.txt
npm ci --prefix frontend
backend/venv/bin/python start_local.py
```

</details>

The [local launcher](start_local.py) opens the [workspace](http://127.0.0.1:3000) when both services are ready. It stores data in `backend/workspace.db` and uploads in `backend/storage/local/`. Press **Ctrl+C** in the launcher window to stop the services.

### Try a question

1. Create an account. In **Documents**, upload a file named `policy.txt` containing the sentence “Employees receive 27 days of annual leave.”
2. Once the file is processed, open **AI Assistant** and ask **How many days of annual leave do employees receive?**
3. In local mode, look for the passage below. Open its source to check it against the uploaded file.

> Employees receive 27 days of annual leave. [Doc 1]

Try `Calculate 25 * 4` in the same chat to see the calculator handle a request that needs no document.

## Workspace

| Area | What you can do |
| --- | --- |
| [Documents](backend/app/services/document_processor.py) | Upload PDF, DOCX or TXT files. Track extraction, chunking and indexing. The default limit is 50 MB per file. |
| [AI Assistant](backend/app/services/chat/) | Revisit conversations, inspect citations and follow tool calls as they run. |
| [Workflows](backend/app/services/workflow/) | Combine searches, tool calls and model steps. Branch on earlier results or pause for review. |
| [Approvals](backend/app/services/approval/) | Review a pending action as a manager, admin or owner. A second person must review the request. |
| [Organizations and members](backend/app/api/routes/organizations.py) | Switch workspaces and manage access through owner, admin, manager, member and viewer roles. |
| [Evaluations](backend/app/services/evaluation/) and [observability](backend/app/services/observability/) | Compare retrieval results against a dataset and inspect request traces, latency and errors. |

**Try an approval** with two accounts in the same organization. Enter `Create a note Travel: Keep receipts for reimbursement.` in the chat. A different authorized reviewer can open **Approvals** to approve or reject the demo action.

## Configuration

The local launcher uses offline search. To generate answers with a cloud model, use the separate backend and frontend setup below. Review what your provider will receive before uploading confidential files.

<details>
<summary><strong>PostgreSQL and a model provider</strong></summary>

Start with the dependencies from [Quickstart](#quickstart). From the repository root, run `docker compose up -d postgres` to start the database in [docker-compose.yml](docker-compose.yml). You can also supply your own PostgreSQL instance with pgvector.

Create `backend/.env` from [backend/.env.example](backend/.env.example). Check the [settings](backend/app/core/config.py) against your environment.

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | Async SQLAlchemy URL starting with `postgresql+asyncpg://`. |
| `JWT_SECRET` | A private, randomly generated signing secret. Keep the environment file out of Git. |
| `LLM_PROVIDER`, `LLM_MODEL` | Choose `openai` or `gemini` and a chat model available to your account. |
| `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL` | Choose the embedding provider. The OpenAI adapter defaults to `text-embedding-3-small`. For Gemini, select a compatible embedding model. |
| `VECTOR_DIMENSION` | Keep the value at `768` to match the [database migration](backend/migrations/versions/b5b7dbfab810_phase_6_pgvector_embeddings.py). |
| `OPENAI_API_KEY`, `GEMINI_API_KEY` | Set the key for each provider you use. |
| `BACKEND_CORS_ORIGINS` | JSON list of allowed frontend origins. |
| `STORAGE_BACKEND` | Use `local` for files on disk or configure the [S3 adapter](backend/app/services/storage/s3.py) for object storage. |

Activate the backend virtual environment. On Windows, run `.\backend\venv\Scripts\Activate.ps1`. On macOS or Linux, run `source backend/venv/bin/activate`.

```sh
cd backend
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal at the repository root, run `npm run dev --prefix frontend`. The frontend reads `NEXT_PUBLIC_API_URL` and defaults to `http://127.0.0.1:8000/api/v1`.

The PostgreSQL workspace has its own accounts and documents. Upload files again to index them with the selected embedding provider.

</details>

<details>
<summary><strong>Docker Compose with all four services</strong></summary>

Copy [.env.example](.env.example) to `.env` at the repository root. Set the database credentials, a unique `JWT_SECRET` and provider keys. Review [docker-compose.prod.yml](docker-compose.prod.yml) before starting. The backend service forwards `LLM_PROVIDER` and the API keys. Add `LLM_MODEL`, `EMBEDDING_PROVIDER` and `EMBEDDING_MODEL` to its environment if you need to override the application defaults.

```sh
docker compose -f docker-compose.prod.yml up -d postgres redis
docker compose -f docker-compose.prod.yml run --rm --build backend alembic upgrade head
docker compose -f docker-compose.prod.yml up -d --build
```

The stack runs PostgreSQL, Redis, FastAPI and Next.js. Configure the public API endpoint, allowed origins, TLS and secret management for your deployment.

</details>

**Running locally** &nbsp; [Web app](http://127.0.0.1:3000) · [API explorer](http://127.0.0.1:8000/api/v1/docs) · [Health](http://127.0.0.1:8000/api/v1/health) · [Database readiness](http://127.0.0.1:8000/api/v1/ready)

## Tests

Run the [backend suite](backend/tests/) in a separate shell with the virtual environment active. The SQLite fixture creates a temporary database. The PostgreSQL fixture resets the tables in `enterprise_ai_test`, so reserve that database for tests.

```sh
cd backend
python -m pip install pytest-asyncio
```

In **PowerShell**

```powershell
$env:ENVIRONMENT = "test"
$env:DATABASE_URL = "sqlite+aiosqlite:///./test.db"
python -m pytest -q
```

In **Bash**

```sh
ENVIRONMENT=test DATABASE_URL=sqlite+aiosqlite:///./test.db python -m pytest -q
```

For a faster check, pass `tests/test_smoke.py` to pytest. Run `npm run build --prefix frontend` from the repository root to check the frontend production build.

[View the CI workflow](.github/workflows/ci.yml) · [See recent runs](https://github.com/taslimzafar/Enterprise-Ai-Assistant/actions/workflows/ci.yml)

---

<p align="center">
  Built by <a href="https://github.com/taslimzafar"><strong>MD Taslim</strong></a> &nbsp; · &nbsp; MIT License
</p>
