import { Router } from "express";
import { fetchTransactions, setTransaction } from "./transaction.controller.js";

const router = Router();

router.get("/", fetchTransactions);
router.post("/", setTransaction);

export default router;
