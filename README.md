<p align="center">
  <img src="frontend/public/favicon.svg" alt="HobbyFund logo" width="112" height="112">
</p>

<h1 align="center">HobbyFund</h1>

<p align="center">
  Plan hobby purchases, set wishlist targets, and track savings in INR.
</p>

## Live site

[Open HobbyFund](https://hobbyfund.vercel.app)

New workspaces start without sample goals or money. Add your first deposit in Savings accounts.

Add, edit, or delete wishlist items and update how much you have saved toward each target. HobbyFund stores your wishlist and language preference in the current browser. Clearing site data resets the workspace. You can export your data or use optional account sync when the deployment has it enabled.

## Workspace pages

- [Overview](https://hobbyfund.vercel.app/) shows funding progress, goal totals, and recently recorded savings.
- [Wishlist](https://hobbyfund.vercel.app/wishlist) lets you manage goals and price history.
- [Savings](https://hobbyfund.vercel.app/savings) lists contribution history by goal.
- [Savings accounts](https://hobbyfund.vercel.app/accounts) tracks manual deposits, withdrawals, and product allocations with CSV statements.
- [Planner](https://hobbyfund.vercel.app/planner) manages the monthly budget and allocations.
- [Reminders](https://hobbyfund.vercel.app/reminders) manages due dates and calendar exports.
- [Settings](https://hobbyfund.vercel.app/settings) contains backups and optional account sync.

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

## Planning and backups

- Record dated contributions and edit or delete entries from each goal's savings history. Existing saved totals carry forward as opening balances.
- Set a purchase date, priority, and goal status. The planner shows the savings needed per week and estimates funding time using monthly allocations.
- Set a monthly budget and assign an amount to each active goal. The planner shows the budget left or the amount over budget.
- Set weekly or monthly reminders, mark them done, or snooze for a day. Reminders appear in the browser when you open HobbyFund. Import the optional calendar file into your calendar app for alerts away from the website.
- Log observed product prices and compare the latest two observations. You can apply the latest recorded price to the goal.
- Export or restore a JSON backup from Settings.

## Enable optional account sync

HobbyFund runs in browser-only mode until a dedicated Supabase project is configured. Apply the SQL migration under `supabase/migrations`, and enable email magic-link sign-in. Set the Supabase Site URL and allowed redirect URLs to the HobbyFund origins you control. Provide `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the Vercel project or in `frontend/.env.local` for development. Rebuild the frontend after configuring these values.

After signing in, you can explicitly save a browser workspace to the cloud or load your last saved copy. Export a backup before replacing either copy if you have changes on both devices.

## Savings accounts

Create Bank savings, UPI, Cash, or Digital wallet accounts to track money manually. Deposits and withdrawals update the running balance. Allocating money increases the linked product’s funding and reduces available funds. Release an allocation to make it available again, or record a purchase to deduct it from the account. Goal contributions recorded on the Savings page are separate from account allocations.

Download a CSV in Savings accounts. JSON workspace backups also include your accounts and transaction history.

The Overview and Wishlist estimate affordability using funds available in one account, including that account’s reservations for the specific product. Marking a goal as purchased records the remaining cost in the selected account and releases any unused reservations for that product. Empty accounts can be deleted. Accounts with transaction history can be archived once their balance reaches zero, and their statements remain available.

Wishlist items support photo uploads. HobbyFund resizes uploads and saves them in browser storage. HTTPS image links and image metadata from supported storefronts can fill the product image. Storefronts may block the lookup or omit an image, in which case a photo can be uploaded manually.
