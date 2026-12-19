# Khutrukey

Hardware + backend + web dashboard for a small Nepali retail shop: track hardware stock, record sales
from the counter, and see today's earnings, profit and the full transaction ledger.

```
khutrukey/
  backend/    Node.js + Express + PostgreSQL API (port 5050)
  frontend/   React + Vite dashboard (port 5173) — already pointed at the backend
  firmware/   ESP32 sketches
```

## 1. Database

You need a running PostgreSQL server. The backend reads its connection from `backend/.env`:

```
PORT = 5050
DB_HOST = localhost
DB_PORT = 5432
DB_NAME = kuntur-db-prototype
DB_USER = admin
DB_PASSWORD = passwordforpostgres
```

Create the database once (any name works as long as it matches `DB_NAME`):

```sql
CREATE DATABASE "kuntur-db-prototype";
```

You do **not** have to create tables by hand. On every start the backend runs
`src/db/schema.js`, which:

- creates `products`, `transactions`, `transaction_items`, `app_profile` if they are missing,
- adds any missing columns to a database created by the earlier prototype backend (nothing is dropped),
- seeds 9 demo hardware items and a default profile the first time the tables are empty.

## 2. Backend

```powershell
cd backend
npm install          # only needed if node_modules is missing
npm start            # or: npm run dev  (restarts on file changes)
```

Expected output:

```
Database connected successfully
Database schema is ready
Khutrukey API running on http://localhost:5050/api
```

## 3. Frontend

`frontend/.env` already contains `VITE_API_URL=http://localhost:5050/api` (the same port as `PORT` in
`backend/.env`). If you change the backend port, update both files.

```powershell
cd frontend
npm install          # only needed if node_modules is missing
npm run dev
```

Open the printed URL (default http://localhost:5173). The top bar should say **"Live from hardware"**;
if it says "Demo data" the UI did not find `VITE_API_URL` (restart the dev server after editing `.env`),
and if it says "Backend offline" the API or PostgreSQL is not running.

The UI also falls back to refreshing every 15 seconds if the live stream is unavailable.

## 4. What the frontend does against the real backend

| Screen | Backend calls |
|---|---|
| Dashboard | `GET /api/transactions` → today's earnings = sum of SELL totals, profit = sum of backend-computed P&L |
| Inventory | `GET /api/inventory`, `PATCH /api/inventory/:id` (Edit details), `DELETE /api/inventory/:id` (soft delete) |
| Transactions | `GET /api/transactions` (P&L column shows backend P&L as a signed percentage) |
| Transaction Form | `POST /api/transactions` with `type: "SELL"` — the backend validates stock, saves the sale and decrements stock in one DB transaction |
| Profile | `GET /api/me`, `PATCH /api/me`, `POST /api/me/password` (default password: `khutrukey`) |
| Live updates | `GET /api/events` (Server-Sent Events) — every new sale pushes `transaction` + `inventory` events to all open tabs |

The full request/response contract is in `frontend/API_CONTRACT.md`.

## 5. Notes

- Selling is the only transaction type the UI creates. `BUY` is still accepted by `POST /api/transactions`
  (it adds stock) so older data and future hardware restock reports keep working.
- `/api/products` is kept as an alias of `/api/inventory`.
- Sales of an item that is not in inventory can be recorded with `itemId: null` and an `itemName`; they are
  saved with SKU `CUSTOM` and do not touch stock.
- Deleting inventory is a soft delete (`is_active = false`) so past transactions keep their item name.
- CORS is open by default for local development; set `CORS_ORIGIN` in `backend/.env` to restrict it.
