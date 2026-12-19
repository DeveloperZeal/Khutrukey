<<<<<<< HEAD
import { getStore } from "../../store/index.js";
import { badRequest } from "../../middleware/errors.js";

=======
import pool from "../../configs/database.js";
import { badRequest, conflict, notFound } from "../../middleware/errors.js";

const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

/** DB row (snake_case) -> HardwareItem returned to the UI (camelCase). */
export function mapProduct(row) {
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    price: num(row.price),
    costPrice: num(row.cost_price),
    stock: Math.trunc(num(row.stock)),
    restockLevel: Math.trunc(num(row.restock_level)),
  };
}

// Some prototype databases stored stock in a "stock_quantity" column.
// Look once at the real columns so inserts/updates keep both in sync.
let cachedColumns = null;
async function productColumns() {
  if (!cachedColumns) {
    const result = await pool.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'products';`,
    );
    cachedColumns = new Set(result.rows.map((row) => row.column_name));
  }
  return cachedColumns;
}

export const getAllProducts = async () => {
  const result = await pool.query(
    `SELECT id, name, code, price, cost_price, stock, restock_level
     FROM products
     WHERE is_active = TRUE
     ORDER BY id ASC;`,
  );
  return result.rows.map(mapProduct);
};

>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
function parsePrice(value, label) {
  const parsed = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isFinite(parsed)) {
    throw badRequest(`${label} must be a number.`);
  }
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return parsed;
}

function parseWholeNumber(value, label) {
  const parsed = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isInteger(parsed)) {
    throw badRequest(`${label} must be a whole number.`);
  }
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return parsed;
}

<<<<<<< HEAD
/** Validates the UI payload and returns camelCase fields (only provided ones when partial). */
export function parseProductInput(data, { partial = false } = {}) {
=======
/** Validates the UI payload and returns snake_case column values (only provided fields when partial). */
function parseProductInput(data, { partial = false } = {}) {
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  const out = {};
  const has = (key) => data[key] !== undefined;

  if (!partial || has("name")) {
    const name = String(data.name ?? "").trim();
    if (!name) throw badRequest("Item name is required.");
    out.name = name.slice(0, 160);
  }
  if (!partial || has("code")) {
    const code = String(data.code ?? "").trim();
    if (!code) throw badRequest("Item code is required.");
    if (code.length > 60) throw badRequest("Item code is too long.");
    out.code = code;
  }
  if (!partial || has("price")) out.price = parsePrice(data.price, "Retail price");
<<<<<<< HEAD
  if (!partial || has("costPrice")) out.costPrice = parsePrice(data.costPrice, "Cost price");
  if (!partial || has("stock")) out.stock = parseWholeNumber(data.stock, "Stock");
  if (!partial || has("restockLevel")) {
    out.restockLevel = parseWholeNumber(data.restockLevel, "Restock level");
=======
  if (!partial || has("costPrice")) out.cost_price = parsePrice(data.costPrice, "Cost price");
  if (!partial || has("stock")) out.stock = parseWholeNumber(data.stock, "Stock");
  if (!partial || has("restockLevel")) {
    out.restock_level = parseWholeNumber(data.restockLevel, "Restock level");
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  }
  return out;
}

<<<<<<< HEAD
export const getAllProducts = async () => getStore().listProducts();

export const createProduct = async (productData = {}) => {
  const fields = parseProductInput(productData);
  return getStore().createProduct(fields);
};

export const updateProduct = async (id, patch = {}) => {
  const fields = parseProductInput(patch, { partial: true });
  return getStore().updateProduct(id, fields);
=======
async function assertCodeFree(code, exceptId = null) {
  const result = await pool.query(
    `SELECT id FROM products WHERE LOWER(code) = LOWER($1) AND ($2::int IS NULL OR id <> $2) LIMIT 1;`,
    [code, exceptId],
  );
  if (result.rowCount > 0) throw conflict(`Code ${code} already exists.`);
}

export const createProduct = async (productData = {}) => {
  const item = parseProductInput(productData);
  await assertCodeFree(item.code);

  const columns = await productColumns();
  const hasStockQuantity = columns.has("stock_quantity");

  const names = ["code", "name", "price", "cost_price", "stock", "restock_level", "is_active"];
  const values = [item.code, item.name, item.price, item.cost_price, item.stock, item.restock_level, true];
  if (hasStockQuantity) {
    names.push("stock_quantity");
    values.push(item.stock);
  }
  const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");

  try {
    const result = await pool.query(
      `INSERT INTO products (${names.join(", ")}) VALUES (${placeholders}) RETURNING *;`,
      values,
    );
    return mapProduct(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") throw conflict(`Code ${item.code} already exists.`);
    throw error;
  }
};

export const updateProduct = async (id, patch = {}) => {
  const existing = await pool.query("SELECT * FROM products WHERE id = $1 AND is_active = TRUE;", [id]);
  if (existing.rowCount === 0) throw notFound("Inventory item not found.");

  const fields = parseProductInput(patch, { partial: true });
  if (fields.code !== undefined) await assertCodeFree(fields.code, id);

  const columns = await productColumns();
  const sets = [];
  const values = [];

  for (const [column, value] of Object.entries(fields)) {
    values.push(value);
    sets.push(`${column} = $${values.length}`);
    if (column === "stock" && columns.has("stock_quantity")) {
      values.push(value);
      sets.push(`stock_quantity = $${values.length}`);
    }
  }

  if (sets.length === 0) return mapProduct(existing.rows[0]);

  values.push(id);
  try {
    const result = await pool.query(
      `UPDATE products SET ${sets.join(", ")} WHERE id = $${values.length} AND is_active = TRUE RETURNING *;`,
      values,
    );
    return mapProduct(result.rows[0]);
  } catch (error) {
    if (error.code === "23505") throw conflict(`Code ${fields.code} already exists.`);
    throw error;
  }
};

export const deleteProduct = async (id) => {
  // Soft delete keeps historical transactions linked to the item.
  const result = await pool.query(
    "UPDATE products SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING id;",
    [id],
  );
  if (result.rowCount === 0) throw notFound("Inventory item not found.");
  return null;
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
};

export const deleteProduct = async (id) => getStore().deleteProduct(id);
