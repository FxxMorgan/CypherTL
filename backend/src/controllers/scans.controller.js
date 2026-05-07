import { pool } from "../db/mysql.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

function toPositiveInt(v) {
  const n = parseInt(v, 10);
  return isNaN(n) || n <= 0 ? null : n;
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100);
}

async function saveLogoFromDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/i);
  if (!match) return null;
  const extMap = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/webp": "webp" };
  const ext = extMap[match[1].toLowerCase()] || "jpg";
  const buffer = Buffer.from(match[3], "base64");
  if (!buffer.length || buffer.length > 4 * 1024 * 1024) return null;
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const fileName = `${Date.now()}-scan-${randomUUID().slice(0, 8)}.${ext}`;
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

// ────────────────────── PUBLIC ──────────────────────

/** GET /v1/scans */
export async function listScans(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = (page - 1) * limit;
    const search = String(req.query.search || "").trim();

    let where = "WHERE 1=1";
    const params = [];
    if (search) {
      where += " AND s.nombre LIKE ?";
      params.push(`%${search}%`);
    }

    const [rows] = await pool.query(
      `SELECT s.id, s.slug, s.nombre, s.logo_url, s.es_verificado, s.created_at,
              (SELECT COUNT(*) FROM scan_miembros sm WHERE sm.scan_id = s.id) AS miembros,
              (SELECT COUNT(*) FROM series se WHERE se.scan_id = s.id AND se.aprobada = 1 AND se.es_publica = 1) AS series_count
       FROM scans s ${where}
       ORDER BY series_count DESC, s.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM scans s ${where}`,
      params
    );

    return res.json({
      success: true,
      data: rows,
      pagination: { total: countRows[0].total, page, limit, totalPages: Math.ceil(countRows[0].total / limit) },
    });
  } catch (err) {
    next(err);
  }
}

/** GET /v1/scans/:slug */
export async function getScanBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").trim();
    if (!slug) return res.status(400).json({ error: "slug requerido" });

    const [rows] = await pool.query(
      `SELECT s.*, 
              (SELECT COUNT(*) FROM scan_miembros sm WHERE sm.scan_id = s.id) AS miembros_count
       FROM scans s WHERE s.slug = ? LIMIT 1`,
      [slug]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Scan no encontrado" });

    const scan = rows[0];

    // Members
    const [members] = await pool.query(
      `SELECT u.id, u.nombre_visible, u.avatar_url, sm.rol
       FROM scan_miembros sm
       JOIN usuarios u ON u.id = sm.usuario_id
       WHERE sm.scan_id = ?
       ORDER BY FIELD(sm.rol, 'owner','editor','member'), sm.unido_en ASC`,
      [scan.id]
    );

    // Published series
    const [series] = await pool.query(
      `SELECT id, slug, titulo, tipo, estado, portada_url, sinopsis
       FROM series
       WHERE scan_id = ? AND aprobada = 1 AND es_publica = 1
       ORDER BY updated_at DESC LIMIT 50`,
      [scan.id]
    );

    return res.json({ success: true, data: { ...scan, miembros: members, series } });
  } catch (err) {
    next(err);
  }
}

// ────────────────────── AUTHENTICATED ──────────────────────

/** POST /v1/scans — Create a scan group */
export async function createScan(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "No autenticado" });

    const nombre = String(req.body.nombre || "").trim();
    if (!nombre || nombre.length < 3) return res.status(400).json({ error: "Nombre debe tener al menos 3 caracteres" });

    const slug = slugify(req.body.slug || nombre);
    if (!slug) return res.status(400).json({ error: "Slug inválido" });

    // Check user doesn't already own a scan
    const [existing] = await pool.query(
      "SELECT id FROM scans WHERE creador_id = ? LIMIT 1",
      [userId]
    );
    if (existing.length > 0) return res.status(400).json({ error: "Ya tienes un scan creado. Solo puedes crear uno." });

    const descripcion = req.body.descripcion ? String(req.body.descripcion).trim().slice(0, 2000) : null;
    const sitioWeb = req.body.sitio_web ? String(req.body.sitio_web).trim().slice(0, 500) : null;
    let logoUrl = null;
    if (req.body.logo_upload) {
      logoUrl = await saveLogoFromDataUrl(req.body.logo_upload);
    }

    const [result] = await pool.query(
      `INSERT INTO scans (slug, nombre, descripcion, logo_url, sitio_web, creador_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [slug, nombre, descripcion, logoUrl, sitioWeb, userId]
    );

    const scanId = result.insertId;

    // Auto-add creator as owner
    await pool.query(
      "INSERT INTO scan_miembros (scan_id, usuario_id, rol) VALUES (?, ?, 'owner')",
      [scanId, userId]
    );

    return res.status(201).json({ success: true, data: { id: scanId, slug, nombre } });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "Ese slug ya está en uso" });
    next(err);
  }
}

/** PUT /v1/scans/:scanId — Edit scan (owner only) */
export async function updateScan(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const userId = req.user?.id;
    if (!scanId) return res.status(400).json({ error: "ID inválido" });

    // Verify ownership
    const [scan] = await pool.query("SELECT id FROM scans WHERE id = ? AND creador_id = ?", [scanId, userId]);
    if (scan.length === 0) return res.status(403).json({ error: "No eres el dueño de este scan" });

    const nombre = String(req.body.nombre || "").trim();
    const descripcion = req.body.descripcion ? String(req.body.descripcion).trim().slice(0, 2000) : null;
    const sitioWeb = req.body.sitio_web ? String(req.body.sitio_web).trim().slice(0, 500) : null;

    let logoUrl = req.body.logo_url || null;
    if (req.body.logo_upload) {
      logoUrl = await saveLogoFromDataUrl(req.body.logo_upload);
    }

    await pool.query(
      "UPDATE scans SET nombre = ?, descripcion = ?, logo_url = ?, sitio_web = ? WHERE id = ?",
      [nombre || scan[0].nombre, descripcion, logoUrl, sitioWeb, scanId]
    );

    return res.json({ success: true, message: "Scan actualizado" });
  } catch (err) {
    next(err);
  }
}

/** POST /v1/scans/:scanId/members — Invite user by email */
export async function addScanMember(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const userId = req.user?.id;
    if (!scanId) return res.status(400).json({ error: "ID inválido" });

    const [scan] = await pool.query("SELECT id FROM scans WHERE id = ? AND creador_id = ?", [scanId, userId]);
    if (scan.length === 0) return res.status(403).json({ error: "No eres el dueño de este scan" });

    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: "Email requerido" });

    const [userRows] = await pool.query("SELECT id FROM usuarios WHERE email = ? LIMIT 1", [email]);
    if (userRows.length === 0) return res.status(404).json({ error: "Usuario no encontrado con ese email" });

    const memberId = userRows[0].id;
    const rol = req.body.rol === "editor" ? "editor" : "member";

    await pool.query(
      "INSERT INTO scan_miembros (scan_id, usuario_id, rol) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE rol = VALUES(rol)",
      [scanId, memberId, rol]
    );

    return res.json({ success: true, message: "Miembro agregado" });
  } catch (err) {
    next(err);
  }
}

/** DELETE /v1/scans/:scanId/members/:memberId */
export async function removeScanMember(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const memberId = toPositiveInt(req.params.memberId);
    const userId = req.user?.id;

    const [scan] = await pool.query("SELECT id FROM scans WHERE id = ? AND creador_id = ?", [scanId, userId]);
    if (scan.length === 0) return res.status(403).json({ error: "No eres el dueño" });

    if (memberId === userId) return res.status(400).json({ error: "No puedes removerte a ti mismo" });

    await pool.query("DELETE FROM scan_miembros WHERE scan_id = ? AND usuario_id = ?", [scanId, memberId]);
    return res.json({ success: true, message: "Miembro removido" });
  } catch (err) {
    next(err);
  }
}

/** GET /v1/scans/my — Get scan the user owns */
export async function getMyScan(req, res, next) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: "No autenticado" });

    const [rows] = await pool.query(
      `SELECT s.*, 
              (SELECT COUNT(*) FROM scan_miembros sm WHERE sm.scan_id = s.id) AS miembros_count,
              (SELECT COUNT(*) FROM series se WHERE se.scan_id = s.id) AS series_total,
              (SELECT COUNT(*) FROM series se WHERE se.scan_id = s.id AND se.aprobada = 0) AS series_pendientes
       FROM scans s WHERE s.creador_id = ? LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) return res.json({ success: true, data: null });
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
}
