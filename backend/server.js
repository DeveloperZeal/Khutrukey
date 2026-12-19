import dotenv from "dotenv";
import app from "./src/app.js";
<<<<<<< HEAD
import { initStore, getStoreInfo } from "./src/store/index.js";
=======
import { ensureSchema } from "./src/db/schema.js";
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

dotenv.config();

const PORT = Number(process.env.PORT) || 5050;

async function startServer() {
  try {
<<<<<<< HEAD
    await initStore();
    const info = getStoreInfo();
=======
    await pool.query("SELECT NOW()");
    console.log("Database connected successfully");
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

    // Creates missing tables / columns and seeds the starting inventory once.
    await ensureSchema();
    console.log("Database schema is ready");

    app.listen(PORT, () => {
      console.log(`Khutrukey API running on http://localhost:${PORT}/api`);
<<<<<<< HEAD
      console.log(`Storage: ${info.driver} (${info.detail})`);
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
    });
  } catch (error) {
    console.error("Failed to start Khutrukey API:", error);
    process.exit(1);
  }
}

startServer();
