<p align="center">
  <img src="frontend/public/favicon.svg" alt="HobbyFund logo" width="112" height="112">
</p>

<h1 align="center">HobbyFund</h1>

<p align="center">
  Plan hobby purchases, set wishlist targets, and track savings in INR.
</p>

## Live site

[Open HobbyFund](https://hobbyfund.vercel.app)

Add, edit, or delete wishlist items and update how much you have saved toward each target. HobbyFund stores your wishlist and language preference in the current browser. Clearing site data resets the workspace. Accounts and cross-device sync are outside this release.

## Run the frontend

Use Node.js 24 and npm.

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). Run `npm run lint`, `npm test`, and `npm run build` from `frontend` for the same frontend checks used in CI.

## Run Django and PostgreSQL

Django provides a database health endpoint for local development. The public Vercel dashboard operates independently of it.

1. Copy `.env.example` to `.env`. Set a unique `DJANGO_SECRET_KEY` and `POSTGRES_PASSWORD`.
2. Start the PostgreSQL service from the repository root and install the Python dependencies in a virtual environment.

```sh
docker compose up -d --wait postgres
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python backend/manage.py migrate
python backend/manage.py test
python backend/manage.py runserver 127.0.0.1:8001
```

With local debug enabled, `GET http://127.0.0.1:8001/api/health/` returns HTTP 200 when PostgreSQL is reachable and 503 when the connection is unavailable. For a separate Django deployment, configure the production hostname, database credentials and TLS, and keep `DJANGO_DEBUG=False`. If a browser client needs cross-origin access, set `DJANGO_CORS_ALLOWED_ORIGINS` to its exact origin.

## Deployment

Vercel builds the Vite app from the `frontend` directory. Production builds come from the GitHub `main` branch.
