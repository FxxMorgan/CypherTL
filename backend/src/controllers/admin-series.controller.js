import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const VALID_TYPES = new Set(["novela", "manga", "anime"]);
const VALID_ESTADOS = new Set(["en_emision", "finalizada", "pausada", "cancelada"]);
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function toPositiveInt(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function normalizeType(value) {
  const normalized = String(value || "").toLowerCase().trim();
  return VALID_TYPES.has(normalized) ? normalized : null;
}

function normalizeEstado(value) {
  const normalized = String(value || "en_emision").toLowerCase().trim();
  return VALID_ESTADOS.has(normalized) ? normalized : "en_emision";
}

function normalizeString(value, max = 1024) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!text) return null;
  return text.slice(0, max);
}

function getBaseUrl() {
  // Return empty string so uploads use relative paths (/uploads/filename.ext)
  // This works regardless of Docker hostname or proxy configuration
  return "";
}

async function saveImageFromDataUrl(req, dataUrl, kind) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|pjpeg|webp));base64,(.+)$/i);
  if (!match) {
    throw badRequest("Formato de imagen invalido. Debe ser data URL base64 (png/jpg/jpeg/webp).");
  }

  const mime = match[1].toLowerCase();
  const base64 = match[3];
  const extensionByMime = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/pjpeg": "jpg",
    "image/webp": "webp",
  };
  const ext = extensionByMime[mime] || "jpg";

  const buffer = Buffer.from(base64, "base64");
  if (!buffer || buffer.length === 0) {
    throw badRequest("Imagen vacia");
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    throw badRequest("Imagen demasiado grande (max 12MB)");
  }

  const uploadsDir = path.resolve(process.cwd(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });

  const fileName = `${Date.now()}-${kind}-${randomUUID().slice(0, 8)}.${ext}`;
  const filePath = path.join(uploadsDir, fileName);

  await fs.writeFile(filePath, buffer);

  return `${getBaseUrl()}/uploads/${fileName}`;
}

export async function getAdminSeries(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;

    const searchTerm = req.query.search || '';
    const type = req.query.type || '';

    let query = "SELECT id, slug, titulo, tipo, estado, es_publica, portada_url, created_at FROM series WHERE 1=1";
    const params = [];

    if (searchTerm) {
      query += " AND titulo LIKE ?";
      params.push(`%${searchTerm}%`);
    }

    if (type) {
      query += " AND tipo = ?";
      params.push(type);
    }

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    params.push(limit, offset);

    const [rows] = await pool.query(query, params);
    
    // Count total
    let countQuery = "SELECT COUNT(*) as total FROM series WHERE 1=1";
    const countParams = [];
    if (searchTerm) {
      countQuery += " AND titulo LIKE ?";
      countParams.push(`%${searchTerm}%`);
    }
    if (type) {
      countQuery += " AND tipo = ?";
      countParams.push(type);
    }
    
    const [countRows] = await pool.query(countQuery, countParams);
    const total = countRows[0].total;

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    next(error);
  }
}

export async function createAdminSeries(req, res, next) {
  try {
    const { slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, portada_upload, banner_upload } = req.body;
    
    if (!titulo || !slug || !tipo) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const normalizedType = normalizeType(tipo);
    if (!normalizedType) {
      return res.status(400).json({ error: "Tipo de serie invalido" });
    }

    const normalizedEstado = normalizeEstado(estado);

    let finalPortadaUrl = normalizeString(portada_url);
    let finalBannerUrl = normalizeString(banner_url);

    if (portada_upload) {
      finalPortadaUrl = await saveImageFromDataUrl(req, portada_upload, "portada");
    }

    if (banner_upload) {
      finalBannerUrl = await saveImageFromDataUrl(req, banner_upload, "banner");
    }

    const [result] = await pool.query(
      `INSERT INTO series (slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(slug).trim(),
        String(titulo).trim(),
        normalizedType,
        normalizedEstado,
        normalizeString(sinopsis, 500000),
        finalPortadaUrl,
        finalBannerUrl,
        generos_json ? JSON.stringify(generos_json) : null,
        normalizeString(idioma, 5) || 'es',
        es_publica !== undefined ? (es_publica ? 1 : 0) : 1,
      ]
    );

    await deleteByPatterns(["v1:mangas:list:*"]);

    return res.status(201).json({
      success: true,
      message: "Serie creada con exito",
      data: { id: result.insertId }
    });

  } catch(err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: "El slug ya existe" });
    }
    next(err);
  }
}

export async function getAdminSeriesById(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    if (!seriesId) {
      return res.status(400).json({ error: "ID de serie invalido" });
    }

    const [rows] = await pool.query(
      `SELECT id, slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, created_at, updated_at
       FROM series
       WHERE id = ?
       LIMIT 1`,
      [seriesId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Serie no encontrada" });
    }

    const item = rows[0];
    let generos = [];
    if (item.generos_json) {
      try {
        const parsed = JSON.parse(item.generos_json);
        if (Array.isArray(parsed)) generos = parsed;
      } catch {
        generos = [];
      }
    }

    return res.json({
      success: true,
      data: {
        ...item,
        generos,
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminSeries(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    if (!seriesId) {
      return res.status(400).json({ error: "ID de serie invalido" });
    }

    const { slug, titulo, tipo, estado, sinopsis, portada_url, banner_url, generos_json, idioma, es_publica, portada_upload, banner_upload } = req.body;

    if (!titulo || !slug || !tipo) {
      return res.status(400).json({ error: "Faltan campos obligatorios" });
    }

    const normalizedType = normalizeType(tipo);
    if (!normalizedType) {
      return res.status(400).json({ error: "Tipo de serie invalido" });
    }

    const normalizedEstado = normalizeEstado(estado);

    let finalPortadaUrl = normalizeString(portada_url);
    let finalBannerUrl = normalizeString(banner_url);

    if (portada_upload) {
      finalPortadaUrl = await saveImageFromDataUrl(req, portada_upload, "portada");
    }

    if (banner_upload) {
      finalBannerUrl = await saveImageFromDataUrl(req, banner_upload, "banner");
    }

    const [result] = await pool.query(
      `UPDATE series
       SET slug = ?, titulo = ?, tipo = ?, estado = ?, sinopsis = ?, portada_url = ?, banner_url = ?, generos_json = ?, idioma = ?, es_publica = ?
       WHERE id = ?`,
      [
        String(slug).trim(),
        String(titulo).trim(),
        normalizedType,
        normalizedEstado,
        normalizeString(sinopsis, 500000),
        finalPortadaUrl,
        finalBannerUrl,
        generos_json ? JSON.stringify(generos_json) : null,
        normalizeString(idioma, 5) || "es",
        es_publica ? 1 : 0,
        seriesId,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Serie no encontrada" });
    }

    await deleteByPatterns(["v1:mangas:list:*", `v1:mangas:${seriesId}`, `v1:mangas:${seriesId}:chapters:*`]);

    return res.json({ success: true, message: "Serie actualizada" });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "El slug ya existe" });
    }
    return next(err);
  }
}

export async function deleteAdminSeries(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    if (!seriesId) {
      return res.status(400).json({ error: "ID de serie invalido" });
    }

    const [result] = await pool.query("DELETE FROM series WHERE id = ?", [seriesId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Serie no encontrada" });
    }

    await deleteByPatterns(["v1:mangas:list:*", `v1:mangas:${seriesId}`, `v1:mangas:${seriesId}:chapters:*`]);

    return res.json({ success: true, message: "Serie eliminada" });
  } catch (error) {
    return next(error);
  }
}
