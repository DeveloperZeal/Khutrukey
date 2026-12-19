// PostgreSQL storage driver. Used when PostgreSQL is reachable and STORAGE is
// "auto" (default) or "postgres". Creates/upgrades its tables on start.

import { badRequest, conflict, notFound, unprocessable } from "../middleware/errors.js";
import { num, round2, toPublicTransaction } from "../lib/ledger.js";
import { DEFAULT_PRODUCTS } from "./defaults.js";

const mapProduct = (row) => ({
  id: row.id,
  name: row.name,
  code: row.code,
  price: num(row.price),
  costPrice: num(row.cost_price),
  stock: Math.trunc(num(row.stock)),
  restockLevel: Math.trunc(num(row.restock_level)),
});

function mapTransactionRow(row) {
  return toPublicTransaction({
    id: row.id,
    type: row.type,
    itemId: row.product_id === null || row.product_id === undefined ? null : Number(row.product_id),
    itemName: row.product_name || row.item_name || "Item",
    sku: row.product_code || "CUSTOM",
    category: row.category || "",
    qty: row.quantity,
    unitPrice: row.unit_price,
    unitCost: row.unit_cost,
    fee: row.fee,
    discount: row.discount,
    total: row.total,
    date: row.created_at,
    status: row.status,
    party: row.party,
    notes: row.note,
  });
}

async function ensureTables(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price NUMERIC(12, 2) NOT NULL DEFAULT 0,
      cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      restock_level INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL DEFAULT 'SELL',
      payment_method TEXT NOT NULL DEFAULT 'cash',
      total NUMERIC(12, 2) NOT NULL DEFAULT 0,
      fee NUMERIC(12, 2) NOT NULL DEFAULT 0,
      discount NUMERIC(12, 2) NOT NULL DEFAULT 0,
      party TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Completed',
      note TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS transaction_items (
      id SERIAL PRIMARY KEY,
      transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      item_name TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
      unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0
    );
  `);
}

async function upgradeLegacyTables(pool) {
  // Columns used by the API that the earlier prototype schema did not have.
  await pool.query(`
    ALTER TABLE products ADD COLUMN IF NOT EXISTS price NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS restock_level INTEGER NOT NULL DEFAULT 10;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
    ALTER TABLE products ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '';
    ALTER TABLE products ADD COLUMN IF NOT EXISTS code TEXT NOT NULL DEFAULT '';

    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'SELL';
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'cash';
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS total NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS fee NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS discount NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS party TEXT NOT NULL DEFAULT '';
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Completed';
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS note TEXT NOT NULL DEFAULT '';
    ALTER TABLE transactions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS product_id INTEGER;
    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS item_name TEXT NOT NULL DEFAULT '';
    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT '';
    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS quantity INTEGER NOT NULL DEFAULT 1;
    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE transaction_items ADD COLUMN IF NOT EXISTS unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0;
    ALTER TABLE transaction_items ALTER COLUMN product_id DROP NOT NULL;
  `);

  // Older product code stored stock in stock_quantity. Copy it over once.
  await pool.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'stock_quantity'
      ) THEN
        EXECUTE 'UPDATE products SET stock = stock_quantity
                 WHERE stock = 0 AND stock_quantity IS NOT NULL AND stock_quantity > 0';
      END IF;
    END $$;
  `);

  try {
    await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS products_code_unique_idx ON products (code);");
  } catch (error) {
    // Existing duplicate codes: the store still checks for duplicates on create/update.
    console.warn("Could not create unique index on products(code):", error.message);
  }
}

async function seedDefaults(pool) {
  const result = await pool.query("SELECT COUNT(*)::int AS n FROM products;");
  if (result.rows[0].n > 0) return;
  for (const item of DEFAULT_PRODUCTS) {
    await pool.query(
      `INSERT INTO products (code, name, price, cost_price, stock, restock_level)
       VALUES ($1, $2, $3, $4, $5, $6);`,
      [item.code, item.name, item.price, item.costPrice, item.stock, item.restockLevel],
    );
  }
  console.log(`Seeded ${DEFAULT_PRODUCTS.length} inventory items`);
}

export async function createPgStore(pool) {
  await ensureTables(pool);
  await upgradeLegacyTables(pool);
  await seedDefaults(pool);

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

  async function assertCodeFree(code, exceptId = null) {
    const result = await pool.query(
      `SELECT id FROM products WHERE LOWER(code) = LOWER($1) AND is_active = TRUE AND ($2::int IS NULL OR id <> $2) LIMIT 1;`,
      [code, exceptId],
    );
    if (result.rowCount > 0) throw conflict(`Code ${code} already exists.`);
  }

  return {
    driver: "postgres",

    async listProducts() {
      const result = await pool.query(
        `SELECT id, name, code, price, cost_price, stock, restock_level
         FROM products
         WHERE is_active = TRUE
         ORDER BY id ASC;`,
      );
      return result.rows.map(mapProduct);
    },

    async createProduct(fields) {
      await assertCodeFree(fields.code);
      const columns = await productColumns();

      // A deleted item is only soft-deleted and its code is still reserved by the UNIQUE
      // constraint. Re-adding that code brings the old row back (same id) instead of failing.
      const archived = await pool.query(
        "SELECT id FROM products WHERE LOWER(code) = LOWER($1) AND is_active = FALSE LIMIT 1;",
        [fields.code],
      );
      if (archived.rowCount > 0) {
        const sets = ["code = $1", "name = $2", "price = $3", "cost_price = $4", "stock = $5", "restock_level = $6", "is_active = TRUE"];
        const params = [fields.code, fields.name, fields.price, fields.costPrice, fields.stock, fields.restockLevel];
        if (columns.has("stock_quantity")) {
          params.push(fields.stock);
          sets.push(`stock_quantity = $${params.length}`);
        }
        params.push(archived.rows[0].id);
        const revived = await pool.query(
          `UPDATE products SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *;`,
          params,
        );
        return mapProduct(revived.rows[0]);
      }

      const names = ["code", "name", "price", "cost_price", "stock", "restock_level", "is_active"];
      const values = [fields.code, fields.name, fields.price, fields.costPrice, fields.stock, fields.restockLevel, true];
      if (columns.has("stock_quantity")) {
        names.push("stock_quantity");
        values.push(fields.stock);
      }
      const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");

      try {
        const result = await pool.query(
          `INSERT INTO products (${names.join(", ")}) VALUES (${placeholders}) RETURNING *;`,
          values,
        );
        return mapProduct(result.rows[0]);
      } catch (error) {
        if (error.code === "23505") throw conflict(`Code ${fields.code} already exists.`);
        throw error;
      }
    },

    async updateProduct(id, fields) {
      const existing = await pool.query("SELECT * FROM products WHERE id = $1 AND is_active = TRUE;", [id]);
      if (existing.rowCount === 0) throw notFound("Inventory item not found.");

      if (fields.code !== undefined) await assertCodeFree(fields.code, id);

      const columns = await productColumns();
      const columnFor = {
        name: "name",
        code: "code",
        price: "price",
        costPrice: "cost_price",
        stock: "stock",
        restockLevel: "restock_level",
      };
      const sets = [];
      const values = [];

      for (const [key, column] of Object.entries(columnFor)) {
        if (fields[key] === undefined) continue;
        values.push(fields[key]);
        sets.push(`${column} = $${values.length}`);
        if (key === "stock" && columns.has("stock_quantity")) {
          values.push(fields[key]);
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
        if (result.rowCount === 0) throw notFound("Inventory item not found.");
        return mapProduct(result.rows[0]);
      } catch (error) {
        if (error.code === "23505") throw conflict(`Code ${fields.code} already exists.`);
        throw error;
      }
    },

    async deleteProduct(id) {
      // Soft delete keeps historical transactions linked to the item.
      const result = await pool.query(
        "UPDATE products SET is_active = FALSE WHERE id = $1 AND is_active = TRUE RETURNING id;",
        [id],
      );
      if (result.rowCount === 0) throw notFound("Inventory item not found.");
      return null;
    },

    async listTransactions() {
      // The UI ledger is one row per item, so each stored transaction is returned
      // with its first line item. New transactions always have exactly one item.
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
      return result.rows.map(mapTransactionRow);
    },

    async createTransaction(input) {
      const columns = await productColumns();
      const syncLegacyStock = columns.has("stock_quantity");

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        let product = null;
        if (input.itemId !== null) {
          // FOR UPDATE locks the row so two sales cannot oversell the same stock.
          const found = await client.query(
            `SELECT id, name, code, price, cost_price, stock, is_active
             FROM products WHERE id = $1 FOR UPDATE;`,
            [input.itemId],
          );
          product = found.rows[0] || null;
          if (!product) throw notFound(`Item ${input.itemId} not found in inventory.`);
          if (!product.is_active) throw badRequest("That item is no longer in inventory.");
        }

        if (input.type === "BUY" && !product) {
          throw badRequest("Buying stock requires an inventory item.");
        }
        if (!product && !input.itemName) {
          throw badRequest("Item name is required for an item that is not in inventory.");
        }
        if (input.type === "SELL" && product && num(product.stock) < input.qty) {
          throw unprocessable(`Only ${Math.trunc(num(product.stock))} units of ${product.name} in stock.`);
        }

        const itemName = product ? product.name : input.itemName;
        const unitCost = product ? num(product.cost_price) : 0;
        const total = round2(input.qty * input.unitPrice);

        const inserted = await client.query(
          `INSERT INTO transactions (type, payment_method, total, fee, discount, party, status, note, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *;`,
          [input.type, "cash", total, input.fee, input.discount, input.party, input.status, input.notes, input.date],
        );
        const transaction = inserted.rows[0];

        await client.query(
          `INSERT INTO transaction_items
             (transaction_id, product_id, item_name, category, quantity, unit_price, unit_cost)
           VALUES ($1, $2, $3, $4, $5, $6, $7);`,
          [transaction.id, product ? product.id : null, itemName, input.category, input.qty, input.unitPrice, unitCost],
        );

        if (product) {
          const delta = input.type === "SELL" ? "-" : "+";
          const extra = syncLegacyStock ? `, stock_quantity = stock ${delta} $1` : "";
          await client.query(
            `UPDATE products SET stock = stock ${delta} $1${extra} WHERE id = $2;`,
            [input.qty, product.id],
          );
        }

        await client.query("COMMIT");

        return toPublicTransaction({
          id: transaction.id,
          type: input.type,
          itemId: product ? product.id : null,
          itemName,
          sku: product ? product.code : "CUSTOM",
          category: input.category,
          qty: input.qty,
          unitPrice: input.unitPrice,
          unitCost,
          fee: input.fee,
          discount: input.discount,
          total,
          date: transaction.created_at || input.date,
          status: input.status,
          party: input.party,
          notes: input.notes,
        });
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
