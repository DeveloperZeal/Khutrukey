import pool from "../../configs/database.js";

const badRequest = (message) => {
  const error = new Error(message);
  error.status = 400;
  return error;
};

export const getAllTransactions = async () => {
  const result = await pool.query(
    `SELECT t.id, t.payment_method, t.total, t.note, t.created_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'product_id', i.product_id,
                  'name', p.name,
                  'quantity', i.quantity,
                  'unit_price', i.unit_price
                )
              ) FILTER (WHERE i.id IS NOT NULL),
              '[]'
            ) AS items
     FROM transactions t
     LEFT JOIN transaction_items i ON i.transaction_id = t.id
     LEFT JOIN products p ON p.id = i.product_id
     GROUP BY t.id
     ORDER BY t.created_at DESC;`,
  );
  return result.rows;
};

export const createTransaction = async (transactionData) => {
  const { payment_method = "cash", note = null, items } = transactionData;

  if (!Array.isArray(items) || items.length === 0) {
    throw badRequest("items must be a non-empty array");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    let total = 0;
    const lines = [];

    for (const item of items) {
      const { product_id, quantity } = item;

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw badRequest("quantity must be a positive integer");
      }

      // FOR UPDATE locks the row, so two sales cannot use the same stock
      const productResult = await client.query(
        "SELECT id, price, cost_price, stock FROM products WHERE id = $1 AND is_active FOR UPDATE;",
        [product_id],
      );
      const product = productResult.rows[0];

      if (!product) {
        throw badRequest(`product ${product_id} not found`);
      }
      if (product.stock < quantity) {
        throw badRequest(`not enough stock for product ${product_id}`);
      }

      total += Number(product.price) * quantity;
      lines.push({ product, quantity });
    }

    const transactionResult = await client.query(
      "INSERT INTO transactions (payment_method, total, note) VALUES ($1, $2, $3) RETURNING *;",
      [payment_method, total, note],
    );
    const transaction = transactionResult.rows[0];

    for (const { product, quantity } of lines) {
      await client.query(
        `INSERT INTO transaction_items
           (transaction_id, product_id, quantity, unit_price, unit_cost)
         VALUES ($1, $2, $3, $4, $5);`,
        [
          transaction.id,
          product.id,
          quantity,
          product.price,
          product.cost_price,
        ],
      );

      await client.query(
        "UPDATE products SET stock = stock - $1 WHERE id = $2;",
        [quantity, product.id],
      );
    }

    await client.query("COMMIT");
    return transaction;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
