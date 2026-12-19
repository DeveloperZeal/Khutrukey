# Khutrukey

Hardware + backend + web dashboard for a small Nepali retail shop: track hardware stock, record sales
from the counter, and see today's earnings, profit and the full transaction ledger.

```
khutrukey/
<<<<<<< HEAD
  backend/    Node.js + Express API (port 5050) — works with no database server
=======
  backend/    Node.js + Express + PostgreSQL API (port 5050)
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  frontend/   React + Vite dashboard (port 5173) — already pointed at the backend
  firmware/   ESP32 sketches
```

<<<<<<< HEAD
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
=======
## 1. Database

You need a running PostgreSQL server. The backend reads its connection from `backend/.env`:

```
PORT = 5050
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
DB_HOST = localhost
DB_PORT = 5432
DB_NAME = kuntur-db-prototype
DB_USER = admin
DB_PASSWORD = passwordforpostgres
```

<<<<<<< HEAD
=======
Create the database once (any name works as long as it matches `DB_NAME`):

>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
```sql
CREATE DATABASE "kuntur-db-prototype";
```

<<<<<<< HEAD
No tables need to be created by hand — on start the backend creates `products`, `transactions` and
`transaction_items` when missing, adds missing columns to databases from the earlier prototype
(nothing is dropped), and seeds the 9 demo items the first time the tables are empty.

There are **no profile features in the backend** (no `app_profile` table, no `/api/me` endpoints).
Profile details shown on the Profile page are saved only in the browser (`localStorage`).
=======
You do **not** have to create tables by hand. On every start the backend runs
`src/db/schema.js`, which:

- creates `products`, `transactions`, `transaction_items`, `app_profile` if they are missing,
- adds any missing columns to a database created by the earlier prototype backend (nothing is dropped),
- seeds 9 demo hardware items and a default profile the first time the tables are empty.
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

## 2. Backend

```powershell
cd backend
npm install          # only needed if node_modules is missing
npm start            # or: npm run dev  (restarts on file changes)
```

<<<<<<< HEAD
Expected output (file fallback when no PostgreSQL is running):

```
PostgreSQL is not reachable (ECONNREFUSED). Falling back to the local file database.
Seeded 9 inventory items into ...\backend\data\db.json
Storage: local file database (...\backend\data\db.json)
Khutrukey API running on http://localhost:5050/api
```

Quick check: http://localhost:5050/api/health returns `{ "ok": true, "service": "khutrukey-backend", "storage": "file", ... }`.

=======
Expected output:

```
Database connected successfully
Database schema is ready
Khutrukey API running on http://localhost:5050/api
```

>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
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
<<<<<<< HEAD
and if it says "Backend offline" the backend is not running.
=======
and if it says "Backend offline" the API or PostgreSQL is not running.
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

The UI also falls back to refreshing every 15 seconds if the live stream is unavailable.

## 4. What the frontend does against the real backend

| Screen | Backend calls |
|---|---|
<<<<<<< HEAD
| Dashboard | `GET /api/transactions` → today's earnings = sum of SELL totals, profit = sum of backend-computed P&L; `GET /api/inventory` |
| Inventory | `GET /api/inventory`; **Add Hardware** → `POST /api/inventory`; **Edit details** → `PATCH /api/inventory/:id`; **Delete** → `DELETE /api/inventory/:id` (soft delete) |
| Transactions | `GET /api/transactions` (P&L column shows backend P&L as a signed percentage) |
| Transaction Form | `POST /api/transactions` with `type: "SELL"` — the backend validates stock, saves the sale and decrements stock in one atomic write |
| Profile | No backend calls — details are stored in the browser's `localStorage` (`khutrukey.profile`) |
| Live updates | `GET /api/events` (Server-Sent Events) — every new sale or inventory change pushes events to all open tabs |
=======
| Dashboard | `GET /api/transactions` → today's earnings = sum of SELL totals, profit = sum of backend-computed P&L |
| Inventory | `GET /api/inventory`, `PATCH /api/inventory/:id` (Edit details), `DELETE /api/inventory/:id` (soft delete) |
| Transactions | `GET /api/transactions` (P&L column shows backend P&L as a signed percentage) |
| Transaction Form | `POST /api/transactions` with `type: "SELL"` — the backend validates stock, saves the sale and decrements stock in one DB transaction |
| Profile | `GET /api/me`, `PATCH /api/me`, `POST /api/me/password` (default password: `khutrukey`) |
| Live updates | `GET /api/events` (Server-Sent Events) — every new sale pushes `transaction` + `inventory` events to all open tabs |
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

The full request/response contract is in `frontend/API_CONTRACT.md`.

## 5. Notes

<<<<<<< HEAD
- Because every write goes to `backend/data/db.json` (or PostgreSQL), items and sales you add are
  still there after refreshing the page or restarting the servers.
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
- Selling is the only transaction type the UI creates. `BUY` is still accepted by `POST /api/transactions`
  (it adds stock) so older data and future hardware restock reports keep working.
- `/api/products` is kept as an alias of `/api/inventory`.
- Sales of an item that is not in inventory can be recorded with `itemId: null` and an `itemName`; they are
  saved with SKU `CUSTOM` and do not touch stock.
<<<<<<< HEAD
- Deleting inventory is a soft delete (`is_active = false` in PostgreSQL / `isActive: false` in the JSON
  file) so past transactions keep their item name.
=======
- Deleting inventory is a soft delete (`is_active = false`) so past transactions keep their item name.
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
- CORS is open by default for local development; set `CORS_ORIGIN` in `backend/.env` to restrict it.
