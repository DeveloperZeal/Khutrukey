import { Router } from "express";
import { fetchTransactions } from "./transacion.controller.js";
import { setTransaction } from "./transacion.controller.js";

const router = Router();

router.get("/", fetchTransactions);
router.post("/", setTransaction);

export default router;
