import bcrypt from "bcryptjs";
import { pool } from "../db/mysql.js";

const VALID_ROLES = new Set(["superadmin", "admin", "editor"]);

function toPositiveInt(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeEmail(value) {
  const text = String(value || "").trim().toLowerCase();
  return text || null;
}

function normalizeRole(value) {
  const role = String(value || "editor").trim().toLowerCase();
  return VALID_ROLES.has(role) ? role : null;
}

function normalizeBool(value, defaultValue = true) {
  if (value === undefined) return defaultValue;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  const text = String(value).trim().toLowerCase();
  return text === "1" || text === "true";
}

export async function getAdminUsers(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || "20"), 10) || 20));
    const offset = (page - 1) * limit;

    const search = String(req.query.search || "").trim();

    let query = "SELECT id, email, rol as role, is_active, created_at, updated_at FROM usuarios WHERE rol != 'user'";
    const params = [];

    if (search) {
      query += " AND email LIKE ?";
      params.push(`%${search}%`);
    }

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const [rows] = await pool.query(query, params);

    let countQuery = "SELECT COUNT(*) AS total FROM usuarios WHERE rol != 'user'";
    const countParams = [];
    if (search) {
      countQuery += " AND email LIKE ?";
      countParams.push(`%${search}%`);
    }

    const [countRows] = await pool.query(countQuery, countParams);
    const total = Number(countRows?.[0]?.total || 0);

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminUserById(req, res, next) {
  try {
    const userId = toPositiveInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: "ID de usuario invalido" });
    }

    const [rows] = await pool.query(
      "SELECT id, email, rol as role, is_active, created_at, updated_at FROM usuarios WHERE id = ? AND rol != 'user' LIMIT 1",
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    return res.json({ success: true, data: rows[0] });
  } catch (error) {
    return next(error);
  }
}

export async function createAdminUser(req, res, next) {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = String(req.body?.password || "");
    const role = normalizeRole(req.body?.role);
    const isActive = normalizeBool(req.body?.is_active, true);

    if (!email || !password || !role) {
      return res.status(400).json({ error: "Email, contraseña y rol son obligatorios" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO usuarios (email, password_hash, rol, is_active) VALUES (?, ?, ?, ?)",
      [email, passwordHash, role, isActive ? 1 : 0]
    );

    return res.status(201).json({
      success: true,
      message: "Usuario creado con exito",
      data: { id: result.insertId },
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ese email ya existe" });
    }
    return next(error);
  }
}

export async function updateAdminUser(req, res, next) {
  try {
    const userId = toPositiveInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: "ID de usuario invalido" });
    }

    const [existingRows] = await pool.query("SELECT id, email, rol as role, is_active FROM usuarios WHERE id = ? AND rol != 'user' LIMIT 1", [userId]);
    if (existingRows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    const existing = existingRows[0];

    const email = req.body?.email !== undefined ? normalizeEmail(req.body.email) : existing.email;
    const role = req.body?.role !== undefined ? normalizeRole(req.body.role) : existing.role;
    const isActive = req.body?.is_active !== undefined ? normalizeBool(req.body.is_active, true) : Number(existing.is_active) === 1;
    const newPassword = String(req.body?.password || "");

    if (!email || !role) {
      return res.status(400).json({ error: "Email o rol invalido" });
    }

    let passwordHash = null;
    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
      }
      passwordHash = await bcrypt.hash(newPassword, 10);
    }

    if (passwordHash) {
      await pool.query(
        "UPDATE usuarios SET email = ?, rol = ?, is_active = ?, password_hash = ? WHERE id = ? AND rol != 'user'",
        [email, role, isActive ? 1 : 0, passwordHash, userId]
      );
    } else {
      await pool.query("UPDATE usuarios SET email = ?, rol = ?, is_active = ? WHERE id = ? AND rol != 'user'", [email, role, isActive ? 1 : 0, userId]);
    }

    return res.json({ success: true, message: "Usuario actualizado" });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ese email ya existe" });
    }
    return next(error);
  }
}

export async function deleteAdminUser(req, res, next) {
  try {
    const userId = toPositiveInt(req.params.userId);
    if (!userId) {
      return res.status(400).json({ error: "ID de usuario invalido" });
    }

    if (Number(req.admin?.id) === userId) {
      return res.status(400).json({ error: "No puedes eliminar tu propio usuario en sesión" });
    }

    const [result] = await pool.query("DELETE FROM usuarios WHERE id = ? AND rol != 'user'", [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }

    return res.json({ success: true, message: "Usuario eliminado" });
  } catch (error) {
    return next(error);
  }
}