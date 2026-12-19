import express from "express";

import productRoutes from "./modules/products/product.routes.js";

const app = express();

// middleware
app.use(express.json());

// routes
app.use("/api/products", productRoutes);

export default app;
