import express from "express";

import inventoryRoutes from "./modules/products/product.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js";
<<<<<<< HEAD
import { eventsHandler } from "./modules/events/events.js";
import { notFoundHandler, errorHandler } from "./middleware/errors.js";
import { getStoreInfo } from "./store/index.js";

const app = express();

// CORS: the UI is served from Vite (another port) so the browser needs these headers.
=======
import profileRoutes from "./modules/profile/profile.routes.js";
import { eventsHandler } from "./modules/events/events.js";
import { notFoundHandler, errorHandler } from "./middleware/errors.js";
import pool from "./configs/database.js";

const app = express();

// CORS — the UI is served from Vite (another port) so the browser needs these headers.
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
// Set CORS_ORIGIN in .env to restrict it to one origin; default allows any origin.
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", process.env.CORS_ORIGIN || "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PATCH,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  return next();
});

app.use(express.json({ limit: "1mb" }));

<<<<<<< HEAD
app.get("/api/health", (req, res) => {
  res.status(200).json({
    ok: true,
    service: "khutrukey-backend",
    storage: getStoreInfo()?.driver || "unknown",
    time: new Date().toISOString(),
  });
=======
app.get("/api/health", async (req, res) => {
  await pool.query("SELECT 1;");
  res.status(200).json({ ok: true, service: "khutrukey-backend", time: new Date().toISOString() });
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
});

// Live updates for the UI (Server-Sent Events)
app.get("/api/events", eventsHandler);

// Endpoints consumed by frontend/src/api/real.js (see frontend/API_CONTRACT.md)
app.use("/api/inventory", inventoryRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/me", profileRoutes);

// Backwards-compatible alias for the old /api/products route
app.use("/api/products", inventoryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

// Backwards-compatible alias for the old /api/products route
app.use("/api/products", inventoryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
