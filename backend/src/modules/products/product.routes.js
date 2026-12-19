import { Router } from "express";
import { fetchProducts } from "./product.controller.js";
import { setProduct } from "./product.controller.js";
const router = Router();

router.get("/", fetchProducts);
router.post("/", setProduct);

export default router;
