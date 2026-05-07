import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db/mysql.js";
import { env } from "../config/env.js";

function signUserToken(payload) {
  return jwt.sign({ ...payload, token_type: "user" }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

function signAdminToken(payload) {
  return jwt.sign({ ...payload, token_type: "admin" }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export async function registerUser(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const displayName = String(req.body?.display_name || "").trim();

    if (!email || !password) {
      return res.status(400).json({ error: "Faltan email o contraseña" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO usuarios (email, password_hash, nombre_visible, is_active) VALUES (?, ?, ?, 1)",
      [email, hash, displayName || null]
    );

    const payload = {
      id: result.insertId,
      email,
      display_name: displayName || null,
      role: "user",
    };

    const token = signUserToken(payload);

    return res.status(201).json({ success: true, token, user: payload });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "El email ya está registrado" });
    }
    return next(error);
  }
}

export async function loginUser(req, res, next) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({ error: "Faltan email o contraseña" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const [rows] = await pool.query(
      "SELECT id, email, password_hash, nombre_visible, is_active, rol, badge_equipada, tema_preferido FROM usuarios WHERE email = ? LIMIT 1",
      [normalizedEmail]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: "Usuario inactivo" });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    const payload = {
      id: user.id,
      email: normalizedEmail,
      display_name: user.nombre_visible || "Usuario",
      role: user.rol || "user",
      badge_equipada: user.badge_equipada || null,
      tema_preferido: user.tema_preferido || "system",
    };

    const token = signUserToken(payload);

    // DUAL TOKEN: If the user is an admin tier, generate the legacy cypher_admin_token to support Dashboard API seamlessly
    if (user.rol && user.rol !== "user") {
      const adminPayload = { id: user.id, email: normalizedEmail, role: user.rol };
      const adminTokenRaw = signAdminToken(adminPayload);
      res.cookie(
        `cypher_admin_token`,
        adminTokenRaw,
        { httpOnly: true, secure: process.env.NODE_ENV === "production", maxAge: 86400000, path: "/" }
      );
    }

    return res.json({ success: true, token, user: payload });
  } catch (error) {
    return next(error);
  }
}

export async function getUserSession(req, res, next) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "No autorizado" });
    }

    const [rows] = await pool.query(
      "SELECT id, email, nombre_visible, is_active, rol, badge_equipada, tema_preferido, created_at FROM usuarios WHERE id = ? LIMIT 1",
      [req.user.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(403).json({ error: "Usuario inactivo o borrado" });
    }

    return res.json({
      success: true,
      user: {
        id: rows[0].id,
        email: rows[0].email,
        display_name: rows[0].nombre_visible || null,
        role: rows[0].rol || "user",
        badge_equipada: rows[0].badge_equipada || null,
        tema_preferido: rows[0].tema_preferido || "system",
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email y contraseña requeridos" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check directly in unified 'usuarios' table
    const [rows] = await pool.query("SELECT * FROM usuarios WHERE email = ? LIMIT 1", [
      normalizedEmail,
    ]);
    const admin = rows[0];

    if (!admin || !admin.rol || admin.rol === 'user') {
      return res.status(401).json({ error: "Acceso denegado. No eres Administrador." });
    }

    if (!admin.is_active) {
      return res.status(403).json({ error: "Usuario inactivo" });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Credenciales inválidas" });
    }

    // Generate Admin JWT
    const payload = {
      id: admin.id,
      email: admin.email,
      role: admin.rol,
    };
    const token = signAdminToken(payload);

    res.cookie(
      `cypher_admin_token`,
      token,
      { httpOnly: true, secure: process.env.NODE_ENV === "production", maxAge: 86400000, path: "/" }
    );

    // Generate User JWT globally
    const userPayload = {
      id: admin.id,
      email: normalizedEmail,
      display_name: admin.nombre_visible || `Admin ${admin.id}`,
      role: admin.rol,
    };
    const userToken = signUserToken(userPayload);

    return res.json({
      success: true,
      token,
      userToken,
      user: payload,
    });
  } catch (error) {
    next(error);
  }
}

export async function getAdminSession(req, res, next) {
  try {
    if (!req.admin) {
      return res.status(401).json({ error: "No autorizado" });
    }

    // Query from the unified usuarios table
    const [rows] = await pool.query(
      "SELECT id, email, rol as role, is_active, nombre_visible FROM usuarios WHERE id = ? LIMIT 1",
      [req.admin.id]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return res.status(403).json({ error: "Usuario inactivo o borrado" });
    }

    const u = rows[0];
    if (u.role === 'user') {
      return res.status(403).json({ error: "Permisos insuficientes" });
    }

    return res.json({
      success: true,
      user: u,
    });
  } catch (error) {
    next(error);
  }
}

