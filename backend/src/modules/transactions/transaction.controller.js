import { getAllTransactions, createTransaction } from "./transaction.service.js";
import { broadcast } from "../events/events.js";

export const fetchTransactions = async (req, res) => {
  const transactions = await getAllTransactions();
  res.status(200).json(transactions);
};

export const setTransaction = async (req, res) => {
  const transaction = await createTransaction(req.body || {});
  // Tell every open dashboard that stock and the ledger changed.
  broadcast("transaction");
  broadcast("inventory");
  res.status(201).json(transaction);
};
