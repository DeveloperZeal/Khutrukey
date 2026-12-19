// Creates the tables the API needs and upgrades databases created by the
// earlier prototype backend (extra columns are added, nothing is dropped).
// Runs automatically on server start (see server.js).

import pool from "../configs/database.js";

export const DEFAULT_PASSWORD = "khutrukey";

const DEFAULT_PRODUCTS = [
  { code: "KHT-POS-02", name: "POS Terminal v2", price: 21000, cost_price: 12000, stock: 420, restock_level: 60 },
  { code: "KHT-BSC-04", name: "Barcode Scanner Wireless", price: 8900, cost_price: 4500, stock: 12, restock_level: 25 },
  { code: "KHT-PRN-11", name: "Receipt Printer Thermal", price: 12500, cost_price: 6800, stock: 280, restock_level: 40 },
  { code: "KHT-RFID-09", name: "RFID Card Reader", price: 4800, cost_price: 2200, stock: 85, restock_level: 20 },
  { code: "KHT-LDG-05", name: "Khutrukey Ledger Mini", price: 16000, cost_price: 8500, stock: 310, restock_level: 50 },
  { code: "KHT-PDA-02", name: "Handheld Inventory PDA", price: 19500, cost_price: 11000, stock: 18, restock_level: 25 },
  { code: "KHT-BIO-07", name: "Biometric Scanner Pro", price: 24000, cost_price: 13500, stock: 140, restock_level: 30 },
  { code: "KHT-CD-12", name: "Cash Drawer Pro", price: 9500, cost_price: 5200, stock: 0, restock_level: 15 },
  { code: "KHT-LBL-21", name: "Thermal Label Roll Pack", price: 900, cost_price: 450, stock: 64, restock_level: 80 },
];

const DEFAULT_PROFILE = {
  account_id: "OWN-7K2M9Q",
  name: "Adrian",
  email: "adrian@khutrukey.com",
  phone: "+977 98XXXXXXXX",
  role: "Owner",
  business_name: "Khutrukey",
  pan_number: "",
  address: "Pokhara, Gandaki Pradesh, Nepal",
};

async function ensureTables() {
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

    CREATE TABLE IF NOT EXISTS app_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      account_id TEXT NOT NULL DEFAULT 'OWN-7K2M9Q',
      name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT '',
      business_name TEXT NOT NULL DEFAULT '',
      pan_number TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      password TEXT NOT NULL DEFAULT '${DEFAULT_PASSWORD}',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

async function upgradeLegacyTables() {
  // Columns used by the new API that the prototype schema did not have.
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
    // Existing duplicate codes: the service still checks for duplicates on create/update.
    console.warn("Could not create unique index on products(code):", error.message);
  }
}

async function seedDefaults() {
  const products = await pool.query("SELECT COUNT(*)::int AS n FROM products;");
  if (products.rows[0].n === 0) {
    for (const item of DEFAULT_PRODUCTS) {
      await pool.query(
        `INSERT INTO products (code, name, price, cost_price, stock, restock_level)
         VALUES ($1, $2, $3, $4, $5, $6);`,
        [item.code, item.name, item.price, item.cost_price, item.stock, item.restock_level],
      );
    }
    console.log(`Seeded ${DEFAULT_PRODUCTS.length} inventory items`);
  }

  await pool.query(
    `INSERT INTO app_profile (id, account_id, name, email, phone, role, business_name, pan_number, address, password)
     VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING;`,
    [
      DEFAULT_PROFILE.account_id,
      DEFAULT_PROFILE.name,
      DEFAULT_PROFILE.email,
      DEFAULT_PROFILE.phone,
      DEFAULT_PROFILE.role,
      DEFAULT_PROFILE.business_name,
      DEFAULT_PROFILE.pan_number,
      DEFAULT_PROFILE.address,
      DEFAULT_PASSWORD,
    ],
  );
}

export async function ensureSchema() {
  await ensureTables();
  await upgradeLegacyTables();
  await seedDefaults();
}
