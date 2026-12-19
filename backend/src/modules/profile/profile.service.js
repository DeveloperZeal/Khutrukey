import pool from "../../configs/database.js";
import { badRequest, unprocessable } from "../../middleware/errors.js";

/** DB row -> Profile returned to the UI. Never exposes the stored password. */
function mapProfile(row) {
  return {
    id: row.account_id,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    role: row.role || "",
    businessName: row.business_name || "",
    panNumber: row.pan_number || "",
    address: row.address || "",
  };
}

async function getRow() {
  const found = await pool.query("SELECT * FROM app_profile WHERE id = 1;");
  if (found.rowCount > 0) return found.rows[0];

  await pool.query(
    `INSERT INTO app_profile (id, account_id, name, email, phone, role, business_name, pan_number, address)
     VALUES (1, 'OWN-7K2M9Q', 'Adrian', 'adrian@khutrukey.com', '', 'Owner', 'Khutrukey', '', '')
     ON CONFLICT (id) DO NOTHING;`,
  );
  return (await pool.query("SELECT * FROM app_profile WHERE id = 1;")).rows[0];
}

const FIELDS = {
  name: "name",
  email: "email",
  phone: "phone",
  role: "role",
  businessName: "business_name",
  panNumber: "pan_number",
  address: "address",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function getProfile() {
  return mapProfile(await getRow());
}

export async function updateProfile(patch = {}) {
  const sets = [];
  const values = [];

  for (const [key, column] of Object.entries(FIELDS)) {
    if (patch[key] === undefined) continue;
    const value = String(patch[key] ?? "").trim();
    if (key === "name" && !value) throw badRequest("Enter your name.");
    if (key === "email" && !EMAIL_RE.test(value)) throw badRequest("Enter a valid email address.");
    values.push(value.slice(0, 200));
    sets.push(`${column} = $${values.length}`);
  }

  if (sets.length === 0) return getProfile();

  await getRow();
  sets.push("updated_at = NOW()");
  const result = await pool.query(
    `UPDATE app_profile SET ${sets.join(", ")} WHERE id = 1 RETURNING *;`,
    values,
  );
  return mapProfile(result.rows[0]);
}

export async function changePassword({ currentPassword, newPassword } = {}) {
  const row = await getRow();

  if (!currentPassword || currentPassword !== row.password) {
    throw unprocessable("Current password is incorrect.");
  }
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    throw unprocessable("New password must be at least 8 characters.");
  }

  await pool.query("UPDATE app_profile SET password = $1, updated_at = NOW() WHERE id = 1;", [
    newPassword,
  ]);
  return null;
}
