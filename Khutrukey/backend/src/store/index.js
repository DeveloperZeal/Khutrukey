// Picks the storage driver at startup.
//
//   STORAGE=auto      PostgreSQL when reachable, otherwise the local file database (default)
//   STORAGE=postgres  PostgreSQL only (startup fails if unreachable)
//   STORAGE=file      always the local file database (backend/data/db.json)

import { createFileStore, resolveDataFile } from "./file.store.js";

let store = null;
let info = null;

function storageMode() {
  const value = String(process.env.STORAGE || "auto").trim().toLowerCase();
  if (["file", "json", "local"].includes(value)) return "file";
  if (["postgres", "postgresql", "pg"].includes(value)) return "postgres";
  return "auto";
}

export async function initStore() {
  const preferred = storageMode();

  if (preferred !== "file") {
    let pool = null;
    try {
      // Imported lazily so STORAGE=file never touches the pg driver.
      pool = (await import("../configs/database.js")).default;
      await pool.query("SELECT 1;");
      const { createPgStore } = await import("./pg.store.js");
      store = await createPgStore(pool);
      info = {
        driver: "postgres",
        detail: `${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || ""}`,
      };
      console.log(`Storage: PostgreSQL (${info.detail})`);
      return info;
    } catch (error) {
      if (pool) await pool.end().catch(() => {});
      if (preferred === "postgres") throw error;
      console.warn(`PostgreSQL is not reachable (${error.code || error.message}). Falling back to the local file database.`);
    }
  }

  const file = resolveDataFile();
  store = createFileStore(file);
  info = { driver: "file", detail: file };
  console.log(`Storage: local file database (${file})`);
  return info;
}

export function getStore() {
  if (!store) throw new Error("Storage is not initialised yet.");
  return store;
}

export function getStoreInfo() {
  return info;
}
