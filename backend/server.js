import dotenv from "dotenv";
import pool from "./src/configs/database.js";
import app from "./src/app.js";
import { ensureSchema } from "./src/db/schema.js";

dotenv.config();

const PORT = Number(process.env.PORT) || 5050;

async function startServer() {
  try {
    await pool.query("SELECT NOW()");
    console.log("Database connected successfully");

    // Creates missing tables / columns and seeds the starting inventory once.
    await ensureSchema();
    console.log("Database schema is ready");

    app.listen(PORT, () => {
      console.log(`Khutrukey API running on http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error("Database connection failed: ", error);
    process.exit(1);
  }
}

startServer();
