import pool from "../../configs/database.js";
import {
  badRequest,
  notFound,
  unprocessable,
} from "../../middleware/errors.js";
import { round2, publicId } from "../../lib/ledger.js";

// Works directly against the PostgreSQL schema:
//   products(id, name, code, price, cost_price, stock, ...)
//   transactions(id, payment_method 'cash'|'online', total, note, created_at)
//   transaction_items(transaction_id, product_id, quantity, unit_price, unit_cost)
// One transaction can hold many items. Totals and P&L are always computed here,
// never trusted from the client.

const PAYMENT_METHODS = ["cash", "online"];

/* ------------------------------ reading ------------------------------ */

function toPublicTransaction(row) {
  const lines = (row.items || []).map((line) => ({
    itemId: line.productId,
    item: line.name,
    sku: line.code,
    qty: Number(line.quantity),
    unitPrice: Number(line.unitPrice),
    unitCost: Number(line.unitCost),
  }));

  const qty = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = Number(row.total);
  const pnl = round2(
    lines.reduce((sum, l) => sum + (l.unitPrice - l.unitCost) * l.qty, 0),
  );
  const first = lines[0];

  // The UI ledger shows one row per transaction. For a single-item sale the fields are exact;
  // for a multi-item sale they summarise it, and `items` has the full breakdown.
  return {
    id: publicId(row.id),
    type: "SELL",
    itemId: first ? first.itemId : null,
    item: first
      ? lines.length > 1
        ? `${first.item} +${lines.length - 1} more`
        : first.item
      : "Cash counter",
    sku: first ? first.sku : "COUNTER",
    category: "",
    icon: "box",
    qty,
    unitPrice:
      lines.length === 1 ? first.unitPrice : qty > 0 ? round2(total / qty) : 0,
    fee: 0,
    discount: 0,
    total,
    pnl,
    date: new Date(row.created_at).toISOString(),
    status: "Completed",
    party: "",
    notes: row.note || "",
    paymentMethod: row.payment_method,
    items: lines.map(({ itemId, item, sku, qty: q, unitPrice }) => ({
      itemId,
      item,
      sku,
      qty: q,
      unitPrice,
    })),
  };
}

const SELECT_TRANSACTIONS = `
  SELECT t.id, t.payment_method, t.total, t.note, t.created_at,
         COALESCE(
           json_agg(
             json_build_object(
               'productId', p.id, 'name', p.name, 'code', p.code,
               'quantity', i.quantity, 'unitPrice', i.unit_price, 'unitCost', i.unit_cost
             ) ORDER BY i.id
           ) FILTER (WHERE i.id IS NOT NULL),
           '[]'::json
         ) AS items
  FROM transactions t
  LEFT JOIN transaction_items i ON i.transaction_id = t.id
  LEFT JOIN products p ON p.id = i.product_id
`;

export const getAllTransactions = async () => {
  const result = await pool.query(
    `${SELECT_TRANSACTIONS} GROUP BY t.id ORDER BY t.created_at DESC, t.id DESC;`,
  );
  return result.rows.map(toPublicTransaction);
};

async function getTransactionById(client, id) {
  const result = await client.query(
    `${SELECT_TRANSACTIONS} WHERE t.id = $1 GROUP BY t.id;`,
    [id],
  );
  return result.rows[0] ? toPublicTransaction(result.rows[0]) : null;
}

/* ------------------------------ validation ------------------------------ */

function parseDate(raw) {
  if (raw === undefined || raw === null || raw === "") return new Date();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw badRequest("Date is not valid.");
  return date;
}

function parseMoney(value, label, { required = false } = {}) {
  if (value === undefined || value === null || value === "") {
    if (required) throw badRequest(`${label} is required.`);
    return null;
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0)
    throw badRequest(`${label} must be a number of 0 or more.`);
  return round2(parsed);
}

/**
 * Accepts either the multi-item shape:
 *   { paymentMethod, notes, date, items: [{ itemId, qty, unitPrice? }] }
 * or the older single-item shape the UI form sends:
 *   { itemId, qty, unitPrice, notes, date }
 * Duplicate products are merged into one line (the table allows one line per product).
 */
function parseLines(body) {
  const rawLines = Array.isArray(body.items)
    ? body.items
    : [
        {
          itemId: body.itemId ?? body.product_id ?? body.productId,
          qty: body.qty,
          unitPrice: body.unitPrice,
        },
      ];

  if (rawLines.length === 0) throw badRequest("Add at least one item.");

  const merged = new Map();
  for (const raw of rawLines) {
    const productId = Number(raw.itemId ?? raw.product_id ?? raw.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw badRequest(
        "Every item needs an inventory itemId (custom items are not supported).",
      );
    }
    const qty = Number(raw.qty ?? raw.quantity);
    if (!Number.isInteger(qty) || qty <= 0)
      throw badRequest("Quantity must be a whole number of 1 or more.");

    const unitPrice = parseMoney(raw.unitPrice, "Unit price");
    if (unitPrice !== null && unitPrice <= 0)
      throw badRequest("Unit price must be greater than 0.");

    const existing = merged.get(productId);
    if (existing) {
      existing.qty += qty;
    } else {
      merged.set(productId, { productId, qty, unitPrice });
    }
  }
  return [...merged.values()];
}

/* ------------------------------ writing ------------------------------ */

export const createTransaction = async (body = {}) => {
  const type = String(body.type ?? "SELL").toUpperCase();
  if (type !== "SELL")
    throw badRequest("Only SELL transactions are supported.");

  const paymentMethod = String(
    body.paymentMethod ?? body.payment_method ?? "cash",
  )
    .trim()
    .toLowerCase();
  if (!PAYMENT_METHODS.includes(paymentMethod))
    throw badRequest("Payment method must be cash or online.");

  // The schema has no columns for these, so refuse rather than silently drop money.
  if (Number(body.fee) > 0 || Number(body.discount) > 0) {
    throw badRequest("Fee and discount are not supported by the database.");
  }

  const createdAt = parseDate(body.date);
  const note =
    String(body.notes ?? body.note ?? "")
      .trim()
      .slice(0, 2000) || null;

  // Cash-counter totals from the ESP32: { payment_method, total, note } with no items.
  // Saved as a plain transactions row; inventory/stock is not touched.
  const hasItems =
    Array.isArray(body.items) ||
    (body.itemId ?? body.product_id ?? body.productId) != null;
  if (
    !hasItems &&
    body.total !== undefined &&
    body.total !== null &&
    body.total !== ""
  ) {
    const total = parseMoney(body.total, "Total", { required: true });
    const inserted = await pool.query(
      `INSERT INTO transactions (payment_method, total, note, created_at)
       VALUES ($1, $2, $3, $4) RETURNING id;`,
      [paymentMethod, total, note, createdAt],
    );
    return getTransactionById(pool, inserted.rows[0].id);
  }

  const lines = parseLines(body);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Lock the products in id order so concurrent sales can neither oversell nor deadlock.
    const ids = lines.map((l) => l.productId).sort((a, b) => a - b);
    const found = await client.query(
      `SELECT id, name, price, cost_price, stock, is_active
       FROM products WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE;`,
      [ids],
    );
    const products = new Map(found.rows.map((p) => [p.id, p]));

    let total = 0;
    const resolved = lines.map((line) => {
      const product = products.get(line.productId);
      if (!product)
        throw notFound(`Item ${line.productId} not found in inventory.`);
      if (!product.is_active)
        throw badRequest(`${product.name} is no longer in inventory.`);
      if (product.stock < line.qty) {
        throw unprocessable(
          `Only ${product.stock} units of ${product.name} in stock.`,
        );
      }
      const unitPrice = line.unitPrice ?? Number(product.price);
      if (unitPrice <= 0)
        throw badRequest(
          `${product.name} has no selling price; enter a unit price.`,
        );
      total += unitPrice * line.qty;
      return { ...line, unitPrice, unitCost: Number(product.cost_price) };
    });
    total = round2(total);

    const inserted = await client.query(
      `INSERT INTO transactions (payment_method, total, note, created_at)
       VALUES ($1, $2, $3, $4) RETURNING id;`,
      [paymentMethod, total, note, createdAt],
    );
    const transactionId = inserted.rows[0].id;

    for (const line of resolved) {
      await client.query(
        `INSERT INTO transaction_items (transaction_id, product_id, quantity, unit_price, unit_cost)
         VALUES ($1, $2, $3, $4, $5);`,
        [
          transactionId,
          line.productId,
          line.qty,
          line.unitPrice,
          line.unitCost,
        ],
      );
      await client.query(
        `UPDATE products SET stock = stock - $1 WHERE id = $2;`,
        [line.qty, line.productId],
      );
    }

    const created = await getTransactionById(client, transactionId);
    await client.query("COMMIT");
    return created;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
};
