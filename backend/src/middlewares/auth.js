import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// Middleware para el Script Uploader Python (Mantiene compatibilidad via token estático)
export function requireApiToken(req, res, next) {
  if (!env.apiToken) {
    return next();
  }

  const authorization = req.headers.authorization || "";
  if (!authorization.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token faltante o malformado (debe ser Bearer)" });
  }

  const incomingToken = authorization.slice("Bearer ".length).trim();
  if (!incomingToken || incomingToken !== env.apiToken) {
    return res.status(401).json({ error: "Token invalido (Uploader API)" });
  }

  return next();
}

// Middleware para usuarios Admin basado en JWT
export function requireAdmin(roles = []) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No autorizado, token requerido" });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "No autorizado, token vacío" });
    }

    try {
      const decoded = jwt.verify(token, env.jwtSecret);

      if (!decoded || !decoded.id) {
        return res.status(401).json({ error: "Token inválido" });
      }

      const userRole = decoded.role;

      // Accept both old admin token_type AND new unified user token if role is elevated
      const ADMIN_ROLES = ['admin', 'superadmin', 'editor'];
      if (!ADMIN_ROLES.includes(userRole)) {
        return res.status(403).json({ error: "Permisos insuficientes" });
      }

      if (roles.length > 0 && !roles.includes(userRole) && userRole !== "superadmin") {
        return res.status(403).json({ error: "Permisos insuficientes" });
      }

      req.admin = decoded;
      next();
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({ error: "Token expirado" });
      }
      return res.status(401).json({ error: "No autorizado" });
    }
  };
}

export function requireUser(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "No autenticado" });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ error: "No autenticado" });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded?.id) {
      return res.status(401).json({ error: "Token inválido" });
    }

    if (decoded.token_type === "admin") {
      return res.status(403).json({ error: "Token de admin no válido para sesión de usuario" });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role || "user",
      display_name: decoded.display_name || null,
    };
    return next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expirado" });
    }
    return res.status(401).json({ error: "No autenticado" });
  }
}

export function optionalUser(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return next();
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!decoded?.id || decoded.token_type === "admin") {
      return next();
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role || "user",
      display_name: decoded.display_name || null,
    };
  } catch {
    // noop
  }

  return next();
}
