<<<<<<< HEAD
import { getStore } from "../../store/index.js";
import { badRequest } from "../../middleware/errors.js";
import { round2 } from "../../lib/ledger.js";

export const getAllTransactions = async () => getStore().listTransactions();

function parseDate(raw) {
  if (raw === undefined || raw === null || raw === "") return new Date();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw badRequest("Date is not valid.");
  return date;
}

function parseOptionalAmount(value, label) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw badRequest(`${label} must be a number.`);
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return round2(parsed);
}

/**
 * Validates the request body, then lets the storage driver resolve the item,
 * check stock, adjust inventory and save the sale. Total and P&L are always
 * computed on the backend, never trusted from the client.
 */
=======
import pool from "../../configs/database.js";
import { badRequest, notFound, unprocessable } from "../../middleware/errors.js";

const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export const publicId = (id) => `TX-${String(id).padStart(5, "0")}`;

/** P&L is always computed here, never trusted from the client. */
function computePnl({ type, qty, unitPrice, unitCost, fee, discount }) {
  if (type === "SELL") {
    return round2((unitPrice - unitCost) * qty - fee - discount);
  }
  return round2(-(fee + discount));
}

function mapTransaction(row) {
  const type = row.type === "BUY" ? "BUY" : "SELL";
  const qty = Math.trunc(num(row.quantity));
  const unitPrice = num(row.unit_price);
  const unitCost = num(row.unit_cost);
  const fee = num(row.fee);
  const discount = num(row.discount);

  return {
    id: publicId(row.id),
    type,
    itemId: row.product_id === null || row.product_id === undefined ? null : Number(row.product_id),
    item: row.product_name || row.item_name || "Item",
    sku: row.product_code || "CUSTOM",
    category: row.category || "",
    icon: "box",
    qty,
    unitPrice,
    fee,
    discount,
    total: num(row.total),
    pnl: computePnl({ type, qty, unitPrice, unitCost, fee, discount }),
    date: new Date(row.created_at).toISOString(),
    status: row.status || "Completed",
    party: row.party || "",
    notes: row.note || "",
  };
}

let hasStockQuantity = null;
async function legacyStockQuantityColumn() {
  if (hasStockQuantity === null) {
    const result = await pool.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'stock_quantity';`,
    );
    hasStockQuantity = result.rowCount > 0;
  }
  return hasStockQuantity;
}

/**
 * The UI ledger is one row per item, so each stored transaction is returned
 * with its first line item. New transactions always have exactly one item.
 */
export const getAllTransactions = async () => {
  const result = await pool.query(`
    SELECT * FROM (
      SELECT DISTINCT ON (t.id)
        t.id, t.type, t.payment_method, t.total, t.fee, t.discount, t.party, t.status,
        t.note, t.created_at,
        i.product_id, i.item_name, i.category, i.quantity, i.unit_price, i.unit_cost,
        p.name AS product_name, p.code AS product_code
      FROM transactions t
      LEFT JOIN transaction_items i ON i.transaction_id = t.id
      LEFT JOIN products p ON p.id = i.product_id
      ORDER BY t.id, i.id
    ) AS ledger
    ORDER BY created_at DESC, id DESC;
  `);
  return result.rows.map(mapTransaction);
};

function parseDate(raw) {
  if (raw === undefined || raw === null || raw === "") return new Date();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw badRequest("Date is not valid.");
  return date;
}

function parseOptionalAmount(value, label) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw badRequest(`${label} must be a number.`);
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return round2(parsed);
}

>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
export const createTransaction = async (transactionData = {}) => {
  const type = String(transactionData.type ?? "SELL").toUpperCase();
  if (!["SELL", "BUY"].includes(type)) {
    throw badRequest("Transaction type must be SELL or BUY.");
<<<<<<< HEAD
  }

  const qty = Number(transactionData.qty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw badRequest("Quantity must be a whole number of 1 or more.");
=======
  }

  const qty = Number(transactionData.qty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw badRequest("Quantity must be a whole number of 1 or more.");
  }

  const unitPrice = Number(transactionData.unitPrice);
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw badRequest("Unit price must be greater than 0.");
  }

  const fee = parseOptionalAmount(transactionData.fee, "Fee");
  const discount = parseOptionalAmount(transactionData.discount, "Discount");
  const date = parseDate(transactionData.date);

  const status = String(transactionData.status || "Completed");
  if (!["Completed", "Processing"].includes(status)) {
    throw badRequest("Status must be Completed or Processing.");
  }

  const party = String(transactionData.party ?? "").trim().slice(0, 160);
  const notes = String(transactionData.notes ?? transactionData.note ?? "").trim().slice(0, 2000);
  const category = String(transactionData.category ?? "").trim().slice(0, 80);
  const itemNameInput = String(transactionData.itemName ?? "").trim().slice(0, 160);

  const rawItemId = transactionData.itemId ?? transactionData.product_id ?? transactionData.productId;
  let itemId = null;
  if (rawItemId !== null && rawItemId !== undefined && rawItemId !== "") {
    itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw badRequest("itemId must be an inventory item id or null.");
    }
  }

  const client = await pool.connect();
  const syncLegacyStock = await legacyStockQuantityColumn();

  try {
    await client.query("BEGIN");

    let product = null;
    if (itemId !== null) {
      // FOR UPDATE locks the row so two sales cannot oversell the same stock.
      const found = await client.query(
        `SELECT id, name, code, price, cost_price, stock, is_active
         FROM products WHERE id = $1 FOR UPDATE;`,
        [itemId],
      );
      product = found.rows[0] || null;
      if (!product) throw notFound(`Item ${itemId} not found in inventory.`);
      if (!product.is_active) throw badRequest("That item is no longer in inventory.");
    }

    if (type === "BUY" && !product) {
      throw badRequest("Buying stock requires an inventory item.");
    }
    if (!product && !itemNameInput) {
      throw badRequest("Item name is required for an item that is not in inventory.");
    }
    if (type === "SELL" && product && num(product.stock) < qty) {
      throw unprocessable(`Only ${Math.trunc(num(product.stock))} units of ${product.name} in stock.`);
    }

    const itemName = product ? product.name : itemNameInput;
    const unitCost = product ? num(product.cost_price) : 0;
    const total = round2(qty * unitPrice);
    const pnl = computePnl({ type, qty, unitPrice, unitCost, fee, discount });

    const inserted = await client.query(
      `INSERT INTO transactions (type, payment_method, total, fee, discount, party, status, note, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *;`,
      [type, "cash", total, fee, discount, party, status, notes, date],
    );
    const transaction = inserted.rows[0];

    await client.query(
      `INSERT INTO transaction_items
         (transaction_id, product_id, item_name, category, quantity, unit_price, unit_cost)
       VALUES ($1, $2, $3, $4, $5, $6, $7);`,
      [transaction.id, product ? product.id : null, itemName, category, qty, unitPrice, unitCost],
    );

    if (product) {
      const delta = type === "SELL" ? "-" : "+";
      const extra = syncLegacyStock ? `, stock_quantity = stock ${delta} $1` : "";
      await client.query(
        `UPDATE products SET stock = stock ${delta} $1${extra} WHERE id = $2;`,
        [qty, product.id],
      );
    }

    await client.query("COMMIT");

    return mapTransaction({
      ...transaction,
      product_id: product ? product.id : null,
      item_name: itemName,
      category,
      quantity: qty,
      unit_price: unitPrice,
      unit_cost: unitCost,
      product_name: product ? product.name : null,
      product_code: product ? product.code : null,
      total,
      fee,
      discount,
      party,
      status,
      note: notes,
      type,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  }

  const unitPrice = Number(transactionData.unitPrice);
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw badRequest("Unit price must be greater than 0.");
  }

  const fee = parseOptionalAmount(transactionData.fee, "Fee");
  const discount = parseOptionalAmount(transactionData.discount, "Discount");
  const date = parseDate(transactionData.date);

  const status = String(transactionData.status || "Completed");
  if (!["Completed", "Processing"].includes(status)) {
    throw badRequest("Status must be Completed or Processing.");
  }

  const party = String(transactionData.party ?? "").trim().slice(0, 160);
  const notes = String(transactionData.notes ?? transactionData.note ?? "").trim().slice(0, 2000);
  const category = String(transactionData.category ?? "").trim().slice(0, 80);
  const itemNameInput = String(transactionData.itemName ?? "").trim().slice(0, 160);

  const rawItemId = transactionData.itemId ?? transactionData.product_id ?? transactionData.productId;
  let itemId = null;
  if (rawItemId !== null && rawItemId !== undefined && rawItemId !== "") {
    itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw badRequest("itemId must be an inventory item id or null.");
    }
  }

  return getStore().createTransaction({
    type,
    itemId,
    itemName: itemNameInput,
    category,
    qty,
    unitPrice,
    fee,
    discount,
    date,
    status,
    party,
    notes,
  });
};
