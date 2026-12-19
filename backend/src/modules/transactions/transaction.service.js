import { getStore } from "../../store/index.js";
import { badRequest } from "../../middleware/errors.js";
import { round2 } from "../../lib/ledger.js";

export const getAllTransactions = async () => getStore().listTransactions();

function parseDate(raw) {
  if (raw === undefined || raw === null || raw === "") return new Date();
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw badRequest("Date is not valid.");
  return date;
}

function parseOptionalAmount(value, label) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw badRequest(`${label} must be a number.`);
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return round2(parsed);
}

/**
 * Validates the request body, then lets the storage driver resolve the item,
 * check stock, adjust inventory and save the sale. Total and P&L are always
 * computed on the backend, never trusted from the client.
 */
export const createTransaction = async (transactionData = {}) => {
  const type = String(transactionData.type ?? "SELL").toUpperCase();
  if (!["SELL", "BUY"].includes(type)) {
    throw badRequest("Transaction type must be SELL or BUY.");
  }

  const qty = Number(transactionData.qty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw badRequest("Quantity must be a whole number of 1 or more.");
  }

  const unitPrice = Number(transactionData.unitPrice);
  if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
    throw badRequest("Unit price must be greater than 0.");
  }

  const fee = parseOptionalAmount(transactionData.fee, "Fee");
  const discount = parseOptionalAmount(transactionData.discount, "Discount");
  const date = parseDate(transactionData.date);

  const status = String(transactionData.status || "Completed");
  if (!["Completed", "Processing"].includes(status)) {
    throw badRequest("Status must be Completed or Processing.");
  }

  const party = String(transactionData.party ?? "").trim().slice(0, 160);
  const notes = String(transactionData.notes ?? transactionData.note ?? "").trim().slice(0, 2000);
  const category = String(transactionData.category ?? "").trim().slice(0, 80);
  const itemNameInput = String(transactionData.itemName ?? "").trim().slice(0, 160);

  const rawItemId = transactionData.itemId ?? transactionData.product_id ?? transactionData.productId;
  let itemId = null;
  if (rawItemId !== null && rawItemId !== undefined && rawItemId !== "") {
    itemId = Number(rawItemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw badRequest("itemId must be an inventory item id or null.");
    }
  }

  return getStore().createTransaction({
    type,
    itemId,
    itemName: itemNameInput,
    category,
    qty,
    unitPrice,
    fee,
    discount,
    date,
    status,
    party,
    notes,
  });
};
