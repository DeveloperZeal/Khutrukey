import express from "express";

import productRoutes from "./modules/products/product.routes.js";
import transactionRoutes from "./modules/transactions/transaction.routes.js"
const app = express();

// middleware
app.use(express.json());

// routes
app.use("/api/products", productRoutes);
app.use("/api/transactions", transactionRoutes);

export default app;
