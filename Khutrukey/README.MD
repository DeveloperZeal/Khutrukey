# Khutrukey

Hardware + backend + web dashboard for a small Nepali retail shop: track hardware stock, record sales
from the counter, and see today's earnings, profit and the full transaction ledger.

```
khutrukey/
  backend/    Node.js + Express API (port 5050) — works with no database server
  frontend/   React + Vite dashboard (port 5173) — already pointed at the backend
  firmware/   ESP32 sketches
```

## Quick start (frontend + backend together)

Run everything from this folder (the one that contains `backend/` and `frontend/`):

```powershell
npm run setup     # once: installs backend + frontend packages
npm run dev       # starts the API on :5050 and the dashboard on :5173
```

Open http://localhost:5173 — the top bar should say **"Live from hardware"**. Stop with `Ctrl+C`.
No database server is needed: without PostgreSQL the backend stores data in `backend/data/db.json`.
(`npm run start` does the same with a production build of the dashboard.)

Prefer two terminals? `cd backend && npm run dev` and `cd frontend && npm run dev` work too.

## 1. Storage (no setup needed)

The backend stores everything (inventory + sales ledger) in one of two places, chosen at startup by
`STORAGE` in `backend/.env`:

| `STORAGE` | Behaviour |
|---|---|
| `auto` (default) | Uses PostgreSQL when it is reachable; otherwise falls back to the local JSON file database. |
| `file` | Always uses the local JSON file database — no PostgreSQL needed. |
| `postgres` | PostgreSQL only; the server refuses to start when it is unreachable. |

**Default local file database:** `backend/data/db.json`. It is created automatically on first start
with the 9 demo inventory items, and every add / edit / delete / sale is written to disk right away
(atomic temp-file + rename), so it survives page refreshes, backend restarts and reboots.

**Optional PostgreSQL:** if you want to use PostgreSQL, create the database once and make sure
`backend/.env` matches:

```
DB_HOST = localhost
DB_PORT = 5432
DB_NAME = kuntur-db-prototype
DB_USER = admin
DB_PASSWORD = passwordforpostgres
```

```sql
CREATE DATABASE "kuntur-db-prototype";
```

No tables need to be created by hand — on start the backend creates `products`, `transactions` and
`transaction_items` when missing, adds missing columns to databases from the earlier prototype
(nothing is dropped), and seeds the 9 demo items the first time the tables are empty.

There are **no profile features in the backend** (no `app_profile` table, no `/api/me` endpoints).
Profile details shown on the Profile page are saved only in the browser (`localStorage`).

## 2. Backend

```powershell
cd backend
npm install          # only needed if node_modules is missing
npm start            # or: npm run dev  (restarts on file changes)
```

Expected output (file fallback when no PostgreSQL is running):

```
PostgreSQL is not reachable (ECONNREFUSED). Falling back to the local file database.
Seeded 9 inventory items into ...\backend\data\db.json
Storage: local file database (...\backend\data\db.json)
Khutrukey API running on http://localhost:5050/api
```

Quick check: http://localhost:5050/api/health returns `{ "ok": true, "service": "khutrukey-backend", "storage": "file", ... }`.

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
and if it says "Backend offline" the backend is not running.

The UI also falls back to refreshing every 15 seconds if the live stream is unavailable.

## 4. What the frontend does against the real backend

| Screen | Backend calls |
|---|---|
| Dashboard | `GET /api/transactions` → today's earnings = sum of SELL totals, profit = sum of backend-computed P&L; `GET /api/inventory` |
| Inventory | `GET /api/inventory`; **Add Hardware** → `POST /api/inventory`; **Edit details** → `PATCH /api/inventory/:id`; **Delete** → `DELETE /api/inventory/:id` (soft delete) |
| Transactions | `GET /api/transactions` (P&L column shows backend P&L as a signed percentage) |
| Transaction Form | `POST /api/transactions` with `type: "SELL"` — the backend validates stock, saves the sale and decrements stock in one atomic write |
| Profile | No backend calls — details are stored in the browser's `localStorage` (`khutrukey.profile`) |
| Live updates | `GET /api/events` (Server-Sent Events) — every new sale or inventory change pushes events to all open tabs |

The full request/response contract is in `frontend/API_CONTRACT.md`.

## 5. Notes

- Because every write goes to `backend/data/db.json` (or PostgreSQL), items and sales you add are
  still there after refreshing the page or restarting the servers.
- Selling is the only transaction type the UI creates. `BUY` is still accepted by `POST /api/transactions`
  (it adds stock) so older data and future hardware restock reports keep working.
- `/api/products` is kept as an alias of `/api/inventory`.
- Sales of an item that is not in inventory can be recorded with `itemId: null` and an `itemName`; they are
  saved with SKU `CUSTOM` and do not touch stock.
- Deleting inventory is a soft delete (`is_active = false` in PostgreSQL / `isActive: false` in the JSON
  file) so past transactions keep their item name.
- CORS is open by default for local development; set `CORS_ORIGIN` in `backend/.env` to restrict it.
