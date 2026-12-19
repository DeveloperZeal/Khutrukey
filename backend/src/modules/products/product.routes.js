import { Router } from "express";
import {
  fetchProducts,
  setProduct,
  patchProduct,
  removeProduct,
} from "./product.controller.js";

// Mounted at /api/inventory (contract) and /api/products (legacy alias).
const router = Router();

router.get("/", fetchProducts);
router.post("/", setProduct);
router.patch("/:id", patchProduct);
router.delete("/:id", removeProduct);

export default router;
