import dotenv from "dotenv";
import app from "./src/app.js";
import { initStore, getStoreInfo } from "./src/store/index.js";

dotenv.config();

const PORT = Number(process.env.PORT) || 5050;

async function startServer() {
  try {
    await initStore();
    const info = getStoreInfo();

    app.listen(PORT, () => {
      console.log(`Khutrukey API running on http://localhost:${PORT}/api`);
      console.log(`Storage: ${info.driver} (${info.detail})`);
    });
  } catch (error) {
    console.error("Failed to start Khutrukey API:", error);
    process.exit(1);
  }
}

startServer();

// change
