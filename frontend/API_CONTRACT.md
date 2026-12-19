# Khutrukey — Backend API contract

The UI never invents numbers. Every list on screen comes from these endpoints. Set the base URL in
`frontend/.env`:

```
VITE_API_URL=http://localhost:5050/api
```

(5050 is `PORT` in `backend/.env`. If `VITE_API_URL` is empty the UI runs on built-in demo data,
shown as "Demo data" in the top bar.)

All responses are JSON and **return the resource directly** (no wrapper object). Errors respond with a
non-2xx status and `{ "message": "human readable text" }` — the UI shows that message.
CORS is enabled on the backend for the Vite dev origin.

There are **no profile endpoints** on the backend. Profile details (name, business name, phone…) are
kept only in the browser (`localStorage["khutrukey.profile"]`, see `src/lib/profile.js`).

## Storage

The backend works with no database server installed:

- `STORAGE=auto` (default): uses PostgreSQL when it is reachable, otherwise the local JSON file
  database at `backend/data/db.json` (created and seeded on first start).
- `STORAGE=file`: always uses `backend/data/db.json` (override the path with `DATA_FILE`).
- `STORAGE=postgres`: requires PostgreSQL; startup fails when it is unreachable.

Both drivers implement the same contract below, and every change is written to disk immediately.

## Read

| Method | Path | Returns |
|---|---|---|
| GET | `/inventory` | `HardwareItem[]` (active items, ordered by `id`) |
| GET | `/transactions` | `Transaction[]` (newest first) |
| GET | `/events` | **Server-Sent Events** stream (see below) |
| GET | `/health` | `{ ok: true, service, storage, time }` (`storage` is `"file"` or `"postgres"`) |

`GET /api/products` is kept as an alias of `GET /api/inventory`.

### HardwareItem (inventory table)
```json
{ "id": 1, "name": "POS Terminal v2", "code": "KHT-POS-02", "price": 21000, "costPrice": 12000, "stock": 420, "restockLevel": 60 }
```
`price` is the **per-unit retail price**, `costPrice` the **per-unit cost**. Status is derived in the UI:
`stock <= 0` out, `stock <= restockLevel` low, else in stock.
On a fresh database the backend seeds these 9 demo items once.

### Transaction
```json
{ "id": "TX-00001", "type": "SELL", "itemId": 1, "item": "POS Terminal v2", "sku": "KHT-POS-02",
  "category": "", "icon": "box", "qty": 4, "unitPrice": 21000, "fee": 350, "discount": 0,
  "total": 84000, "pnl": 35650, "date": "2026-12-19T10:14:00.000Z", "status": "Completed",
  "party": "Himalayan Retail Mart", "notes": "" }
```
* `type`: `"BUY"` | `"SELL"` (the UI only creates `SELL`; `BUY` is kept for hardware/legacy rows).
* `status`: `"Completed"` | `"Processing"`.
* `itemId`: inventory item `id`, or `null` for a custom item sold outside the inventory
  (`sku` is then `"CUSTOM"`).
* `id`: `TX-` + the zero-padded stored id.
* `total = qty * unitPrice`.
* **P&L is computed by the backend** (any `pnl`/`total` sent by a client is ignored):
  SELL `pnl = (unitPrice - unitCost) * qty - fee - discount` (custom items have `unitCost = 0`);
  BUY `pnl = -(fee + discount)`.

### Live stream — `GET /events`
`Content-Type: text/event-stream`. Whenever inventory is added/edited/deleted or a sale is recorded,
the backend pushes:
```
data: {"type":"transaction"}

data: {"type":"inventory"}
```
(`"all"` also works; `"ping"` is ignored and is sent every 25 s to keep the stream open.)
The UI re-fetches the matching list. If the stream is down the UI falls back to polling every 15 s
and the top bar says so.

## Write

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/transactions` | `{ type, itemId \| null, itemName, category, qty, unitPrice, fee, discount, party, status, notes, date }` | `201` the created `Transaction`. Adjusts stock in the same atomic write (SELL −qty, BUY +qty) and rejects overselling with `422` (`Only N units of <item> in stock.`). |
| POST | `/inventory` | `{ name, code, price, costPrice, stock, restockLevel }` | `201` the created `HardwareItem` (`409` if code exists, case-insensitive) |
| PATCH | `/inventory/:id` | any subset of the fields above | `200` the updated `HardwareItem` (`404` if unknown, `409` if the new code is taken) |
| DELETE | `/inventory/:id` | — | `204` (soft delete; past transactions keep the item name) |

## What the frontend calls

| Screen | Calls |
|---|---|
| Dashboard / Transactions | `GET /api/transactions`, `GET /api/inventory`, `GET /api/events` |
| Inventory | `GET /api/inventory`, `POST /api/inventory` (Add Hardware), `PATCH /api/inventory/:id` (Edit details), `DELETE /api/inventory/:id` (Delete) |
| Transaction Form (Record sale) | `POST /api/transactions` with `type: "SELL"`, then `GET /api/inventory` to pick up the new stock |
| Profile | none — browser `localStorage` only |
