# Khutrukey — Backend API contract

The UI never invents numbers. Every list on screen comes from these endpoints, which the backend
fills from what the hardware reports. Set the base URL in `frontend/.env`:

```
VITE_API_URL=http://localhost:4000/api
```

If `VITE_API_URL` is empty the UI runs on built-in demo data (shown as "Demo data" in the top bar).
Auth: if a token is stored in `localStorage["khutrukey.token"]` it is sent as `Authorization: Bearer <token>`.
Errors: respond with non-2xx and `{ "message": "human readable text" }` — the UI shows that message.

## Read (hardware → backend → UI)

| Method | Path | Returns |
|---|---|---|
| GET | `/inventory` | `HardwareItem[]` |
| GET | `/transactions` | `Transaction[]` (any order; UI sorts) |
| GET | `/me` | `Profile` |
| GET | `/events` | **Server-Sent Events** stream (see below) |

### HardwareItem (inventory table)
```json
{ "id": 1, "name": "POS Terminal v2", "code": "KHT-POS-02", "price": 21000, "costPrice": 12000, "stock": 420, "restockLevel": 60 }
```
`price` is the **per-unit retail price**, `costPrice` the **per-unit cost**. Status is derived in the UI:
`stock <= 0` out, `stock <= restockLevel` low, else in stock.

### Transaction
```json
{ "id": "TX-94822", "type": "SELL", "itemId": "KHT-POS-02", "item": "POS Terminal v2", "sku": "KHT-POS-02",
  "category": "POS Terminals", "icon": "monitor", "qty": 4, "unitPrice": 21000, "fee": 350, "discount": 0,
  "total": 84000, "pnl": 35650, "date": "2026-12-19T10:14:00Z", "status": "Completed",
  "party": "Himalayan Retail Mart", "notes": "" }
```
* `type`: `"BUY"` | `"SELL"`; `status`: `"Completed"` | `"Processing"`.
* `total = qty * unitPrice`.
* **P&L is computed by the backend**: SELL `pnl = (unitPrice - unitCost) * qty - fee - discount`; BUY `pnl = -(fee + discount)`.

### Profile
```json
{ "id": "3kLb5I...I0Kf", "name": "Adrian", "email": "a@b.com", "phone": "", "role": "Owner",
  "businessName": "Khutrukey", "panNumber": "", "address": "" }
```

### Live stream — `GET /events`
`Content-Type: text/event-stream`. Whenever a device reports a sale/purchase or changes stock, send:
```
data: {"type":"transaction"}

data: {"type":"inventory"}
```
(`"profile"` and `"all"` also work; `"ping"` is ignored.) The UI re-fetches the matching list. The token is passed
as `?token=` because `EventSource` can't set headers. If the stream is down the UI falls back to polling every 15 s
and the top bar says so. Remember CORS headers for the dev origin.

## Write (UI → backend)

| Method | Path | Body | Returns |
|---|---|---|---|
| POST | `/transactions` | `{ type, itemId \| null, itemName, category, qty, unitPrice, fee, discount, party, status, notes, date }` | the created `Transaction`. Must adjust stock (BUY +qty, SELL −qty) and reject overselling with 422. |
| POST | `/inventory` | `{ name, code, price, costPrice, stock, restockLevel }` | created `HardwareItem` (409 if code exists) |
| PATCH | `/inventory/:id` | any subset of the fields above | updated `HardwareItem` |
| DELETE | `/inventory/:id` | — | 204 |
| PATCH | `/me` | `{ name, email, phone, role, businessName, panNumber, address }` | updated `Profile` |
| POST | `/me/password` | `{ currentPassword, newPassword }` | 204 (422 with message if wrong) |
