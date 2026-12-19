import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
<<<<<<< HEAD
  // Give up quickly when no local PostgreSQL is running (the store then falls back to the file DB).
  connectionTimeoutMillis: Number(process.env.DB_CONNECT_TIMEOUT_MS) || 3000,
=======
  connectionTimeoutMillis: 10000,
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
});

pool.on("error", (err) => {
  console.error("PostgreSQL pool error: ", err.message);
});

export default pool;
