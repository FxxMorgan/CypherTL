// Temp script: generate fresh bcrypt hash and update admin password directly in the DB
import bcrypt from "bcryptjs";
import { pool } from "./db/mysql.js";

async function fixAdmin() {
  const email = "admin@cypher.test";
  const password = "admin123";
  
  const hash = await bcrypt.hash(password, 10);
  console.log("Generated hash:", hash);
  
  // Check if admin exists
  const [rows] = await pool.query("SELECT id, email, role FROM admins WHERE email = ?", [email]);
  
  if (rows.length > 0) {
    console.log("Existing admin found:", rows[0]);
    await pool.query("UPDATE admins SET password_hash = ?, role = 'superadmin', is_active = 1 WHERE email = ?", [hash, email]);
    console.log("Password updated for", email);
  } else {
    await pool.query("INSERT INTO admins (email, password_hash, role, is_active) VALUES (?, ?, 'superadmin', 1)", [email, hash]);
    console.log("Admin created:", email);
  }
  
  // Verify it works
  const [check] = await pool.query("SELECT id, email, password_hash, role FROM admins WHERE email = ?", [email]);
  const verified = await bcrypt.compare(password, check[0].password_hash);
  console.log("Verification:", verified ? "SUCCESS" : "FAILED");
  
  process.exit(0);
}

fixAdmin().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
