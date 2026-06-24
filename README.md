## Setup

1. `cp .env.example .env`
2. `docker compose up -d`   # starts Postgres on host port 5544
3. `uv sync`                # installs dependencies
4. `uv run uvicorn app.main:app --reload`
5. Open http://localhost:8000/health — should return {"status":"ok"}