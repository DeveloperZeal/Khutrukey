import pool from "../../configs/database.js";

export const getAllProducts = async () => {
  const result = await pool.query("SELECT * FROM products;");
  return result.rows;
};

export const createProduct = async (productData) => {
  const { code, name, price, cost_price, stock_quantity } = productData;

  const result = await pool.query(
    "INSERT INTO products (code, name, price, cost_price, stock_quantity) VALUES ($1, $2, $3, $4, $5) RETURNING *;",
    [code, name, price, cost_price, stock_quantity],
  );

  return result.rows[0];
};
