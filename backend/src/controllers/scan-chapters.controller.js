import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function badRequest(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function toPositiveInt(v) {
  const n = parseInt(v, 10);
  return isNaN(n) || n <= 0 ? null : n;
}

/**
 * Middleware helper: verifies the user is an owner/editor in the scan
 * that owns the given series. Returns { scanId, seriesRow } or sends 403.
 */
async function verifyScanSeriesAccess(userId, seriesId) {
  const [seriesRows] = await pool.query(
    "SELECT id, tipo, scan_id, aprobada FROM series WHERE id = ? LIMIT 1",
    [seriesId]
  );
  if (seriesRows.length === 0) return { error: "Serie no encontrada", status: 404 };

  const series = seriesRows[0];
  if (!series.scan_id) return { error: "Esta serie no pertenece a un scan", status: 403 };

  const [membership] = await pool.query(
    "SELECT rol FROM scan_miembros WHERE scan_id = ? AND usuario_id = ? LIMIT 1",
    [series.scan_id, userId]
  );
  if (membership.length === 0) return { error: "No eres miembro del scan dueño de esta serie", status: 403 };
  if (membership[0].rol === "member") return { error: "Necesitas ser editor u owner", status: 403 };

  return { series, scanId: series.scan_id };
}

async function saveImageFromDataUrl(dataUrl, kind) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  if (!dataUrl.startsWith("data:")) return null;
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|pjpeg|webp));base64,(.+)$/i);
  if (!match) throw badRequest("Formato de imagen invalido. Debe ser data URL base64 (png/jpg/jpeg/webp).");
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/jpg": "jpg", "image/pjpeg": "jpg", "image/webp": "webp" }[match[1].toLowerCase()] || "jpg";
  const buffer = Buffer.from(match[3], "base64");
  if (!buffer.length) throw badRequest("Imagen vacia");
  if (buffer.length > MAX_IMAGE_BYTES) throw badRequest("Imagen demasiado grande (max 12MB)");
  const uploadsDir = path.resolve(process.cwd(), "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const fileName = `${Date.now()}-${kind}-${randomUUID().slice(0, 8)}.${ext}`;
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

// ──────────── LIST CHAPTERS ────────────

/** GET /v1/scans/series/:seriesId/chapters */
export async function getScanSeriesChapters(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const userId = req.user?.id;
    if (!seriesId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });

    const [rows] = await pool.query(
      `SELECT c.id, c.serie_id, c.numero_capitulo, c.numero_volumen, c.titulo, c.resumen,
              c.es_publicado, c.fecha_publicacion, c.eliminado_por_scan
       FROM capitulos c WHERE c.serie_id = ?
       ORDER BY c.numero_capitulo ASC`,
      [seriesId]
    );

    return res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
}

/** GET /v1/scans/series/:seriesId/chapters/:chapterId */
export async function getScanChapterById(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const chapterId = toPositiveInt(req.params.chapterId);
    const userId = req.user?.id;

    if (!seriesId || !chapterId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });

    const [rows] = await pool.query(
      `SELECT c.id, c.serie_id, c.numero_capitulo, c.numero_volumen, c.titulo, c.resumen,
              c.es_publicado, c.fecha_publicacion, c.eliminado_por_scan
       FROM capitulos c WHERE c.id = ? AND c.serie_id = ? LIMIT 1`,
      [chapterId, seriesId]
    );

    if (rows.length === 0) return res.status(404).json({ error: "Capítulo no encontrado" });
    const chapter = rows[0];

    if (access.series.tipo === "novela") {
      const [textRows] = await pool.query("SELECT contenido, formato FROM capitulo_texto WHERE capitulo_id = ? LIMIT 1", [chapterId]);
      chapter.content = textRows[0]?.contenido || "";
      chapter.content_format = textRows[0]?.formato || "markdown";
    } else {
      const [assetRows] = await pool.query("SELECT tipo_asset, url FROM capitulo_assets WHERE capitulo_id = ? ORDER BY posicion ASC", [chapterId]);
      if (access.series.tipo === "manga") {
        chapter.images = assetRows.filter(a => a.tipo_asset === "imagen").map(a => a.url);
      } else if (access.series.tipo === "anime") {
        const video = assetRows.find(a => a.tipo_asset === "video");
        chapter.video_url = video ? video.url : "";
      }
    }

    return res.json({ success: true, data: chapter });
  } catch (err) {
    next(err);
  }
}

// ──────────── CREATE NOVEL CHAPTER ────────────

/** POST /v1/scans/series/:seriesId/chapters/novel */
export async function createScanNovelChapter(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const userId = req.user?.id;
    if (!seriesId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });
    if (access.series.tipo !== "novela") return res.status(400).json({ error: "Esta serie no es de tipo novela" });

    const chapterNumber = parseFloat(req.body.chapter_number);
    if (!chapterNumber || chapterNumber <= 0) return res.status(400).json({ error: "chapter_number es obligatorio" });

    const content = String(req.body.content || "").trim();
    if (!content) return res.status(400).json({ error: "content es obligatorio" });

    const title = String(req.body.title || `Capítulo ${chapterNumber}`).trim();
    const summary = req.body.summary ? String(req.body.summary).trim() : null;
    const textFormat = req.body.content_format || "markdown";
    const isPublished = req.body.status === "published" ? 1 : 0;
    const volumeNumber = req.body.volume_number ? parseInt(req.body.volume_number) : null;

    const words = content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean).length;
    const readingMinutes = Math.max(1, Math.ceil(words / 220));

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        `INSERT INTO capitulos (serie_id, numero_capitulo, numero_volumen, titulo, resumen, es_publicado, fecha_publicacion, payload_json)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)`,
        [seriesId, chapterNumber, volumeNumber, title, summary, isPublished,
         JSON.stringify({ source: "scan", kind: "novel_chapter", text_format: textFormat })]
      );

      const chapterId = result.insertId;

      await connection.query(
        "INSERT INTO capitulo_texto (capitulo_id, contenido, formato, palabras, minutos_lectura) VALUES (?, ?, ?, ?, ?)",
        [chapterId, content, textFormat, words, readingMinutes]
      );

      await connection.commit();
      connection.release();

      await deleteByPatterns([`v1:mangas:${seriesId}:chapters:*`]);

      return res.status(201).json({ success: true, data: { id: chapterId, numero_capitulo: chapterNumber } });
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "Ya existe un capítulo con ese número" });
    next(err);
  }
}

// ──────────── CREATE COMIC CHAPTER ────────────

/** POST /v1/scans/series/:seriesId/chapters/comic */
export async function createScanComicChapter(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const userId = req.user?.id;
    if (!seriesId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });
    if (access.series.tipo !== "manga") return res.status(400).json({ error: "Esta serie no es de tipo manga" });

    const chapterNumber = parseFloat(req.body.chapter_number);
    if (!chapterNumber || chapterNumber <= 0) return res.status(400).json({ error: "chapter_number es obligatorio" });

    const images = req.body.images;
    if (!Array.isArray(images) || images.length === 0) return res.status(400).json({ error: "images[] es obligatorio" });

    const title = String(req.body.title || `Capítulo ${chapterNumber}`).trim();
    const summary = req.body.summary ? String(req.body.summary).trim() : null;
    const isPublished = req.body.status === "published" ? 1 : 0;
    const volumeNumber = req.body.volume_number ? parseInt(req.body.volume_number) : null;

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        `INSERT INTO capitulos (serie_id, numero_capitulo, numero_volumen, titulo, resumen, es_publicado, fecha_publicacion, payload_json)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)`,
        [seriesId, chapterNumber, volumeNumber, title, summary, isPublished,
         JSON.stringify({ source: "scan", kind: "comic_chapter", total_pages: images.length })]
      );

      const chapterId = result.insertId;

      for (let i = 0; i < images.length; i++) {
        let imageUrl = images[i];
        // If it's a data URL, save it
        if (typeof imageUrl === "string" && imageUrl.startsWith("data:")) {
          imageUrl = await saveImageFromDataUrl(imageUrl, "page") || imageUrl;
        }
        await connection.query(
          "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, 'imagen', ?, ?)",
          [chapterId, imageUrl, i + 1]
        );
      }

      await connection.commit();
      connection.release();

      await deleteByPatterns([`v1:mangas:${seriesId}:chapters:*`]);

      return res.status(201).json({ success: true, data: { id: chapterId, numero_capitulo: chapterNumber, pages: images.length } });
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "Ya existe un capítulo con ese número" });
    next(err);
  }
}

// ──────────── CREATE ANIME EPISODE ────────────

/** POST /v1/scans/series/:seriesId/chapters/anime */
export async function createScanAnimeEpisode(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const userId = req.user?.id;
    if (!seriesId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });
    if (access.series.tipo !== "anime") return res.status(400).json({ error: "Esta serie no es de tipo anime" });

    const episodeNumber = parseFloat(req.body.episode_number);
    if (!episodeNumber || episodeNumber <= 0) return res.status(400).json({ error: "episode_number es obligatorio" });

    const videoUrl = String(req.body.video_url || req.body.m3u8_url || "").trim();
    if (!videoUrl) return res.status(400).json({ error: "video_url o m3u8_url es obligatorio" });

    const title = String(req.body.title || `Episodio ${episodeNumber}`).trim();
    const summary = req.body.summary ? String(req.body.summary).trim() : null;
    const isPublished = req.body.status === "published" ? 1 : 0;

    const isHls = videoUrl.includes(".m3u8");
    const videoType = isHls ? "hls" : "mp4";

    const connection = await pool.getConnection();
    await connection.beginTransaction();

    try {
      const [result] = await connection.query(
        `INSERT INTO capitulos (serie_id, numero_capitulo, titulo, resumen, es_publicado, fecha_publicacion, payload_json)
         VALUES (?, ?, ?, ?, ?, NOW(), ?)`,
        [seriesId, episodeNumber, title, summary, isPublished,
         JSON.stringify({ source: "scan", kind: "anime_episode", video_type: videoType, duration: req.body.duration || null })]
      );

      const chapterId = result.insertId;

      await connection.query(
        "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, 'video', ?, 1)",
        [chapterId, videoUrl]
      );

      if (req.body.thumbnail_url) {
        let thumbUrl = req.body.thumbnail_url;
        if (thumbUrl.startsWith("data:")) thumbUrl = await saveImageFromDataUrl(thumbUrl, "thumb") || thumbUrl;
        await connection.query(
          "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, 'thumbnail', ?, 1)",
          [chapterId, thumbUrl]
        );
      }

      await connection.commit();
      connection.release();

      await deleteByPatterns([`v1:mangas:${seriesId}:chapters:*`]);

      return res.status(201).json({ success: true, data: { id: chapterId, numero_capitulo: episodeNumber } });
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") return res.status(400).json({ error: "Ya existe un episodio con ese número" });
    next(err);
  }
}

// ──────────── UPDATE CHAPTER ────────────

/** PUT /v1/scans/series/:seriesId/chapters/:chapterId */
export async function updateScanChapter(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const chapterId = toPositiveInt(req.params.chapterId);
    const userId = req.user?.id;
    
    if (!seriesId || !chapterId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });

    const { title, summary, content, images, video_url } = req.body;
    
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        "UPDATE capitulos SET titulo = ?, resumen = ? WHERE id = ? AND serie_id = ?",
        [title || null, summary || null, chapterId, seriesId]
      );

      // Handle content updates based on series type
      if (access.series.tipo === "novela" && content !== undefined) {
        // Calculate words and reading time
        const cleanText = content.replace(/[*_#\[\]()>`~-]/g, " ");
        const words = cleanText.split(/\s+/).filter((w) => w.length > 0).length;
        const mins = Math.max(1, Math.ceil(words / 200));

        await connection.query(
          "UPDATE capitulo_texto SET contenido = ?, palabras = ?, minutos_lectura = ? WHERE capitulo_id = ?",
          [content, words, mins, chapterId]
        );
      } else if (access.series.tipo === "manga" && Array.isArray(images)) {
        await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);
        
        if (images.length > 0) {
          const values = images.map((url, i) => [chapterId, "imagen", url, i]);
          await connection.query(
            "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES ?",
            [values]
          );
        }
      } else if (access.series.tipo === "anime" && video_url !== undefined) {
        await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);
        
        if (video_url.trim()) {
          await connection.query(
            "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, ?, ?, ?)",
            [chapterId, "video", video_url.trim(), 0]
          );
        }
      }

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    await deleteByPatterns([`v1:chapters:${chapterId}`, `v1:mangas:${seriesId}:chapters:*`]);

    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
}

// ──────────── DELETE CHAPTER (SOFT DELETE) ────────────

/** DELETE /v1/scans/series/:seriesId/chapters/:chapterId */
export async function deleteScanChapter(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const chapterId = toPositiveInt(req.params.chapterId);
    const userId = req.user?.id;
    
    if (!seriesId || !chapterId || !userId) return res.status(400).json({ error: "Datos inválidos" });

    const access = await verifyScanSeriesAccess(userId, seriesId);
    if (access.error) return res.status(access.status).json({ error: access.error });

    // Soft delete: set es_publicado to 0 and eliminado_por_scan to 1
    // Admin needs to approve the hard deletion.
    await pool.query(
      "UPDATE capitulos SET es_publicado = 0, eliminado_por_scan = 1 WHERE id = ? AND serie_id = ?",
      [chapterId, seriesId]
    );

    await deleteByPatterns([`v1:chapters:${chapterId}`, `v1:mangas:${seriesId}:chapters:*`]);

    return res.json({ success: true, message: "Capítulo marcado para eliminación. Pendiente de aprobación admin." });
  } catch (err) {
    next(err);
  }
}
