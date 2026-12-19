// Local JSON-file database. Used automatically when PostgreSQL is not reachable,
// or always when STORAGE=file. No database server is needed.
//
// Data lives in backend/data/db.json (override with DATA_FILE in backend/.env).
// Every change is written to a temp file first and then renamed over the real
// file, so an interrupted write can never leave a half-written database.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { badRequest, conflict, notFound, unprocessable } from "../middleware/errors.js";
import { num, round2, toPublicTransaction } from "../lib/ledger.js";
import { DEFAULT_PRODUCTS } from "./defaults.js";

const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function resolveDataFile() {
  const configured = String(process.env.DATA_FILE || "").trim();
  if (!configured) return path.join(BACKEND_ROOT, "data", "db.json");
  return path.isAbsolute(configured) ? configured : path.resolve(BACKEND_ROOT, configured);
}

function freshDatabase() {
  const now = new Date().toISOString();
  return {
    version: 1,
    nextProductId: DEFAULT_PRODUCTS.length + 1,
    nextTransactionId: 1,
    products: DEFAULT_PRODUCTS.map((item, index) => ({
      id: index + 1,
      name: item.name,
      code: item.code,
      price: item.price,
      costPrice: item.costPrice,
      stock: item.stock,
      restockLevel: item.restockLevel,
      isActive: true,
      createdAt: now,
    })),
    transactions: [],
  };
}

/** Accepts files written by this backend and fills in anything missing. */
function normalize(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.products) || !Array.isArray(raw.transactions)) {
    throw new Error("expected an object with products[] and transactions[]");
  }

  const products = raw.products.map((item) => ({
    id: Math.trunc(num(item.id)),
    name: String(item.name ?? ""),
    code: String(item.code ?? ""),
    price: round2(num(item.price)),
    costPrice: round2(num(item.costPrice ?? item.cost_price)),
    stock: Math.trunc(num(item.stock ?? item.stock_quantity)),
    restockLevel: Math.trunc(num(item.restockLevel ?? item.restock_level)),
    isActive: item.isActive !== false && item.is_active !== false,
    createdAt: item.createdAt || item.created_at || new Date().toISOString(),
  }));

  const transactions = raw.transactions.map((tx) => {
    const id = typeof tx.id === "string" ? Number(tx.id.replace(/^TX-/i, "")) : Number(tx.id);
    return {
      id: Math.trunc(id),
      type: tx.type === "BUY" ? "BUY" : "SELL",
      itemId: tx.itemId === null || tx.itemId === undefined ? null : Number(tx.itemId),
      itemName: String(tx.itemName ?? tx.item ?? ""),
      sku: String(tx.sku ?? "CUSTOM"),
      category: String(tx.category ?? ""),
      qty: Math.trunc(num(tx.qty ?? tx.quantity)),
      unitPrice: num(tx.unitPrice ?? tx.unit_price),
      unitCost: num(tx.unitCost ?? tx.unit_cost),
      fee: num(tx.fee),
      discount: num(tx.discount),
      total: num(tx.total),
      date: tx.date || tx.createdAt || new Date().toISOString(),
      status: tx.status || "Completed",
      party: tx.party || "",
      notes: tx.notes ?? tx.note ?? "",
    };
  });

  const maxProductId = products.reduce((max, item) => Math.max(max, item.id || 0), 0);
  const maxTxId = transactions.reduce((max, tx) => Math.max(max, tx.id || 0), 0);

  return {
    version: 1,
    nextProductId: Math.max(Math.trunc(num(raw.nextProductId)), maxProductId + 1),
    nextTransactionId: Math.max(Math.trunc(num(raw.nextTransactionId)), maxTxId + 1),
    products,
    transactions,
  };
}

function persist(db, file) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(db, null, 2)}\n`, "utf8");
  fs.renameSync(tmp, file);
}

const toPublicProduct = (item) => ({
  id: item.id,
  name: item.name,
  code: item.code,
  price: item.price,
  costPrice: item.costPrice,
  stock: item.stock,
  restockLevel: item.restockLevel,
});

const PRODUCT_FIELDS = ["name", "code", "price", "costPrice", "stock", "restockLevel"];

export function createFileStore(file = resolveDataFile()) {
  let db;
  let seeded = false;

  if (fs.existsSync(file)) {
    const raw = fs.readFileSync(file, "utf8");
    if (raw.trim() === "") {
      db = freshDatabase();
      seeded = true;
    } else {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw new Error(`Data file ${file} is not valid JSON (${error.message}). Fix or remove it to start fresh.`);
      }
      try {
        db = normalize(parsed);
      } catch (error) {
        throw new Error(`Data file ${file} has an unexpected format: ${error.message}.`);
      }
    }
  } else {
    db = freshDatabase();
    seeded = true;
  }

  if (seeded) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    persist(db, file);
    console.log(`Seeded ${db.products.length} inventory items into ${file}`);
  }

  /** Runs a change against the in-memory data and saves it atomically. */
  function mutate(change) {
    const snapshot = JSON.stringify(db);
    try {
      const result = change();
      persist(db, file);
      return result;
    } catch (error) {
      db = JSON.parse(snapshot);
      throw error;
    }
  }

  function assertCodeFree(code, exceptId = null) {
    const needle = String(code).toLowerCase();
    const clash = db.products.some((item) => item.isActive && item.code.toLowerCase() === needle && item.id !== exceptId);
    if (clash) throw conflict(`Code ${code} already exists.`);
  }

  return {
    driver: "file",
    dataFile: file,

    async listProducts() {
      return db.products
        .filter((item) => item.isActive)
        .sort((a, b) => a.id - b.id)
        .map(toPublicProduct);
    },

    async createProduct(fields) {
      return mutate(() => {
        assertCodeFree(fields.code);

        // A deleted item is only soft-deleted. Re-adding its code brings the old row
        // back (same id, so old transactions stay linked) instead of failing.
        const archived = db.products.find((item) => !item.isActive && item.code.toLowerCase() === fields.code.toLowerCase());
        if (archived) {
          Object.assign(archived, {
            name: fields.name,
            code: fields.code,
            price: round2(fields.price),
            costPrice: round2(fields.costPrice),
            stock: fields.stock,
            restockLevel: fields.restockLevel,
            isActive: true,
          });
          return toPublicProduct(archived);
        }

        const product = {
          id: db.nextProductId++,
          name: fields.name,
          code: fields.code,
          price: round2(fields.price),
          costPrice: round2(fields.costPrice),
          stock: fields.stock,
          restockLevel: fields.restockLevel,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        db.products.push(product);
        return toPublicProduct(product);
      });
    },

    async updateProduct(id, fields) {
      return mutate(() => {
        const product = db.products.find((item) => item.id === id && item.isActive);
        if (!product) throw notFound("Inventory item not found.");
        if (fields.code !== undefined) assertCodeFree(fields.code, id);
        for (const key of PRODUCT_FIELDS) {
          if (fields[key] === undefined) continue;
          product[key] = key === "price" || key === "costPrice" ? round2(fields[key]) : fields[key];
        }
        return toPublicProduct(product);
      });
    },

    async deleteProduct(id) {
      return mutate(() => {
        // Soft delete keeps historical transactions linked to the item.
        const product = db.products.find((item) => item.id === id && item.isActive);
        if (!product) throw notFound("Inventory item not found.");
        product.isActive = false;
        return null;
      });
    },

    async listTransactions() {
      return db.transactions
        .map((tx) => ({ ...tx }))
        .sort((a, b) => {
          const diff = new Date(b.date).getTime() - new Date(a.date).getTime();
          return diff !== 0 ? diff : b.id - a.id;
        })
        .map(toPublicTransaction);
    },

    async createTransaction(input) {
      return mutate(() => {
        let product = null;
        if (input.itemId !== null) {
          product = db.products.find((item) => item.id === input.itemId) || null;
          if (!product) throw notFound(`Item ${input.itemId} not found in inventory.`);
          if (!product.isActive) throw badRequest("That item is no longer in inventory.");
        }

        if (input.type === "BUY" && !product) {
          throw badRequest("Buying stock requires an inventory item.");
        }
        if (!product && !input.itemName) {
          throw badRequest("Item name is required for an item that is not in inventory.");
        }
        if (input.type === "SELL" && product && product.stock < input.qty) {
          throw unprocessable(`Only ${product.stock} units of ${product.name} in stock.`);
        }

        const itemName = product ? product.name : input.itemName;
        const unitCost = product ? product.costPrice : 0;
        const total = round2(input.qty * input.unitPrice);

        const record = {
          id: db.nextTransactionId++,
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
          date: new Date(input.date).toISOString(),
          status: input.status,
          party: input.party,
          notes: input.notes,
        };
        db.transactions.push(record);
        if (product) product.stock += input.type === "SELL" ? -input.qty : input.qty;

        return toPublicTransaction(record);
      });
    },
  };
}
