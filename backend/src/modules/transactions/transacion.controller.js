import { getAllTransactions } from "./transaction.service.js";
import { createTransaction } from "./transaction.service.js";

export const fetchTransactions = async (req, res) => {
  try {
    const products = await getAllTransactions();

    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    console.error("error fetching product: ", error);
    res.status(500).json({
      success: false,
      message: "failed to fetch products",
    });
  }
};

export const setTransaction = async (req, res) => {
  try {
    const product = await createTransaction(req.body);

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Error creating product: ", error);
    res.status(500).json({ message: "internal server error" });
  }
};
