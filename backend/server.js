import dotenv from "dotenv";
import pool from "./src/configs/database.js";
import app from "./src/app.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await pool.query("SELECT NOW()");

    console.log("Database connected successfully");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed: ", error);
    process.exit(1);
  }
}

startServer();
