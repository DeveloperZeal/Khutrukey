import {
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "./product.service.js";
import { badRequest } from "../../middleware/errors.js";
<<<<<<< HEAD
import { broadcast } from "../events/events.js";
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00

const parseId = (raw) => {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw badRequest("Invalid inventory item id.");
  return id;
};

// Express 5 forwards rejected promises to the error middleware automatically.
export const fetchProducts = async (req, res) => {
  const products = await getAllProducts();
  res.status(200).json(products);
};

export const setProduct = async (req, res) => {
  const product = await createProduct(req.body || {});
<<<<<<< HEAD
  broadcast("inventory");
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  res.status(201).json(product);
};

export const patchProduct = async (req, res) => {
  const product = await updateProduct(parseId(req.params.id), req.body || {});
<<<<<<< HEAD
  broadcast("inventory");
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  res.status(200).json(product);
};

export const removeProduct = async (req, res) => {
  await deleteProduct(parseId(req.params.id));
<<<<<<< HEAD
  broadcast("inventory");
=======
>>>>>>> 07ad388837b4651274dc28f4312c0f3337d17f00
  res.status(204).end();
};
