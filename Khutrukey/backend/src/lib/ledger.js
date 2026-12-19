// Shared transaction/ledger helpers used by both storage drivers.
// P&L and totals are always computed on the backend, never trusted from the client.

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const num = (value) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export const publicId = (id) => `TX-${String(id).padStart(5, "0")}`;

/** P&L: SELL earns the margin minus fees/discounts, BUY only costs fees/discounts. */
export function computePnl({ type, qty, unitPrice, unitCost, fee, discount }) {
  if (type === "SELL") {
    return round2((unitPrice - unitCost) * qty - fee - discount);
  }
  return round2(-(fee + discount));
}

/**
 * Converts a stored transaction record into the public Transaction shape
 * returned by GET /api/transactions and POST /api/transactions.
 */
export function toPublicTransaction(tx) {
  const type = tx.type === "BUY" ? "BUY" : "SELL";
  const qty = Math.trunc(num(tx.qty));
  const unitPrice = num(tx.unitPrice);
  const unitCost = num(tx.unitCost);
  const fee = num(tx.fee);
  const discount = num(tx.discount);
  const itemId = tx.itemId === null || tx.itemId === undefined ? null : Number(tx.itemId);
  const rawId = typeof tx.id === "string" && tx.id.startsWith("TX-") ? tx.id : publicId(tx.id);

  return {
    id: rawId,
    type,
    itemId,
    item: tx.itemName || "Item",
    sku: tx.sku || "CUSTOM",
    category: tx.category || "",
    icon: "box",
    qty,
    unitPrice,
    fee,
    discount,
    total: num(tx.total ?? round2(qty * unitPrice)),
    pnl: computePnl({ type, qty, unitPrice, unitCost, fee, discount }),
    date: new Date(tx.date).toISOString(),
    status: tx.status || "Completed",
    party: tx.party || "",
    notes: tx.notes || "",
  };
}
