import { getAllProducts } from "./product.service.js";
import { createProduct } from "./product.service.js";

export const fetchProducts = async (req, res) => {
  try {
    const products = await getAllProducts();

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

export const setProduct = async (req, res) => {
  try {
    const product = await createProduct(req.body);

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Error creating product: ", error);
    res.status(500).json({ message: "internal server error" });
  }
};
