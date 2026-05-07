import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";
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
    .slice(0, 180);
}

const VALID_TYPES = new Set(["novela", "manga", "anime"]);
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

async function saveImageFromDataUrl(dataUrl, kind) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  if (!dataUrl.startsWith("data:")) return null;
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|pjpeg|webp));base64,(.+)$/i);
  if (!match) throw badRequest("Formato de imagen invalido. Debe ser data URL base64 (png/jpg/jpeg/webp).");
  const extMap = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/pjpeg": "jpg", "image/webp": "webp" };
  const ext = extMap[match[1].toLowerCase()] || "jpg";
  const buffer = Buffer.from(match[3], "base64");
  if (!buffer.length) throw badRequest("Imagen vacia");
  if (buffer.length > MAX_IMAGE_BYTES) throw badRequest("Imagen demasiado grande (max 12MB)");
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const fileName = `${Date.now()}-${kind}-${randomUUID().slice(0, 8)}.${ext}`;
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

/**
 * POST /v1/scans/:scanId/series
 * Scan members submit a new series — auto-set aprobada=0, es_publica=0
 */
export async function submitScanSeries(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const userId = req.user?.id;
    if (!scanId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    // Verify membership
    const [membership] = await pool.query(
      "SELECT rol FROM scan_miembros WHERE scan_id = ? AND usuario_id = ? LIMIT 1",
      [scanId, userId]
    );
    if (membership.length === 0) return res.status(403).json({ error: "No eres miembro de este scan" });
    if (membership[0].rol === "member") {
      return res.status(403).json({ error: "Necesitas ser editor u owner para subir series" });
    }

    const { titulo, tipo, sinopsis, generos_json, idioma } = req.body;
    if (!titulo || !tipo) return res.status(400).json({ error: "titulo y tipo son obligatorios" });

    const normalizedType = VALID_TYPES.has(String(tipo).toLowerCase()) ? String(tipo).toLowerCase() : null;
    if (!normalizedType) return res.status(400).json({ error: "Tipo inválido" });

    const slug = slugify(req.body.slug || titulo);
    if (!slug) return res.status(400).json({ error: "Slug inválido" });

    let portadaUrl = null;
    let bannerUrl = null;
    if (req.body.portada_upload) portadaUrl = await saveImageFromDataUrl(req.body.portada_upload, "portada");
    if (req.body.banner_upload) bannerUrl = await saveImageFromDataUrl(req.body.banner_upload, "banner");

    const [result] = await pool.query(
      `INSERT INTO series (slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, scan_id, aprobada)
       VALUES (?, ?, ?, 'en_emision', ?, ?, ?, ?, ?, 0, ?, 0)`,
      [
        slug,
        String(titulo).trim(),
        normalizedType,
        sinopsis ? String(sinopsis).trim().slice(0, 500000) : null,
        portadaUrl,
        bannerUrl,
        generos_json ? JSON.stringify(generos_json) : null,
        idioma || "es",
        scanId,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Serie enviada para aprobación. Un admin la revisará pronto.",
      data: { id: result.insertId, slug, aprobada: false },
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "El slug ya existe" });
    next(err);
  }
}

/**
 * GET /v1/scans/:scanId/series
 * List series for a scan (for scan dashboard — includes pending)
 */
export async function getScanSeries(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const userId = req.user?.id;
    if (!scanId) return res.status(400).json({ error: "ID inválido" });

    // Check membership
    const [membership] = await pool.query(
      "SELECT rol FROM scan_miembros WHERE scan_id = ? AND usuario_id = ? LIMIT 1",
      [scanId, userId]
    );
    if (membership.length === 0) return res.status(403).json({ error: "No eres miembro de este scan" });

    const [rows] = await pool.query(
      `SELECT id, slug, titulo, tipo, estado, portada_url, es_publica, aprobada, created_at, updated_at
       FROM series WHERE scan_id = ? ORDER BY created_at DESC`,
      [scanId]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /v1/scans/:scanId/series/:seriesId
 * Edit an existing series submitted by the scan.
 */
export async function updateScanSeries(req, res, next) {
  try {
    const scanId = toPositiveInt(req.params.scanId);
    const seriesId = toPositiveInt(req.params.seriesId);
    const userId = req.user?.id;
    
    if (!scanId || !seriesId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    // Verify membership
    const [membership] = await pool.query(
      "SELECT rol FROM scan_miembros WHERE scan_id = ? AND usuario_id = ? LIMIT 1",
      [scanId, userId]
    );
    if (membership.length === 0) return res.status(403).json({ error: "No eres miembro de este scan" });
    if (membership[0].rol === "member") {
      return res.status(403).json({ error: "Necesitas ser editor u owner para editar series" });
    }

    // Verify series belongs to scan
    const [series] = await pool.query("SELECT id FROM series WHERE id = ? AND scan_id = ?", [seriesId, scanId]);
    if (series.length === 0) return res.status(404).json({ error: "Serie no encontrada o no pertenece a tu scan" });

    const { titulo, sinopsis, generos_json, idioma, estado } = req.body;
    
    let portadaUrl = null;
    let bannerUrl = null;
    if (req.body.portada_upload) portadaUrl = await saveImageFromDataUrl(req.body.portada_upload, "portada");
    if (req.body.banner_upload) bannerUrl = await saveImageFromDataUrl(req.body.banner_upload, "banner");

    // Updates
    const updates = [];
    const values = [];

    if (titulo) { updates.push("titulo = ?"); values.push(String(titulo).trim()); }
    if (sinopsis) { updates.push("sinopsis = ?"); values.push(String(sinopsis).trim()); }
    if (generos_json) { updates.push("generos_json = ?"); values.push(JSON.stringify(generos_json)); }
    if (idioma) { updates.push("idioma = ?"); values.push(idioma); }
    if (estado) { updates.push("estado = ?"); values.push(estado); }
    if (portadaUrl) { updates.push("portada_url = ?"); values.push(portadaUrl); }
    if (bannerUrl) { updates.push("banner_url = ?"); values.push(bannerUrl); }

    if (updates.length > 0) {
      // Mark as requiring admin review again
      updates.push("editado_por_scan_pendiente = 1");
      
      values.push(seriesId, scanId);
      await pool.query(
        `UPDATE series SET ${updates.join(", ")} WHERE id = ? AND scan_id = ?`,
        values
      );
    }

    await deleteByPatterns([`v1:mangas:*`, `v1:mangas:${seriesId}`]);

    return res.json({ success: true, message: "Serie actualizada. Pendiente de revisión." });
  } catch (err) {
    next(err);
  }
}

