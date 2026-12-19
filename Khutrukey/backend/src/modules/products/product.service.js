import { getStore } from "../../store/index.js";
import { badRequest } from "../../middleware/errors.js";

function parsePrice(value, label) {
  const parsed = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isFinite(parsed)) {
    throw badRequest(`${label} must be a number.`);
  }
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return parsed;
}

function parseWholeNumber(value, label) {
  const parsed = Number(value);
  if (value === "" || value === null || value === undefined || !Number.isInteger(parsed)) {
    throw badRequest(`${label} must be a whole number.`);
  }
  if (parsed < 0) throw badRequest(`${label} cannot be negative.`);
  return parsed;
}

/** Validates the UI payload and returns camelCase fields (only provided ones when partial). */
export function parseProductInput(data, { partial = false } = {}) {
  const out = {};
  const has = (key) => data[key] !== undefined;

  if (!partial || has("name")) {
    const name = String(data.name ?? "").trim();
    if (!name) throw badRequest("Item name is required.");
    out.name = name.slice(0, 160);
  }
  if (!partial || has("code")) {
    const code = String(data.code ?? "").trim();
    if (!code) throw badRequest("Item code is required.");
    if (code.length > 60) throw badRequest("Item code is too long.");
    out.code = code;
  }
  if (!partial || has("price")) out.price = parsePrice(data.price, "Retail price");
  if (!partial || has("costPrice")) out.costPrice = parsePrice(data.costPrice, "Cost price");
  if (!partial || has("stock")) out.stock = parseWholeNumber(data.stock, "Stock");
  if (!partial || has("restockLevel")) {
    out.restockLevel = parseWholeNumber(data.restockLevel, "Restock level");
  }
  return out;
}

export const getAllProducts = async () => getStore().listProducts();

export const createProduct = async (productData = {}) => {
  const fields = parseProductInput(productData);
  return getStore().createProduct(fields);
};

export const updateProduct = async (id, patch = {}) => {
  const fields = parseProductInput(patch, { partial: true });
  return getStore().updateProduct(id, fields);
};

export const deleteProduct = async (id) => getStore().deleteProduct(id);
