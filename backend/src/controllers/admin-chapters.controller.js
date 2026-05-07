import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

function toPositiveInt(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export async function getAdminChapters(req, res, next) {
  try {
    const seriesId = parseInt(req.params.seriesId);
    if (isNaN(seriesId)) {
      return res.status(400).json({ error: "ID de serie inválido" });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const [rows] = await pool.query(
      `SELECT c.id, c.numero_capitulo, c.titulo, c.es_publicado, c.fecha_publicacion, c.created_at 
       FROM capitulos c
       WHERE c.serie_id = ?
       ORDER BY c.numero_capitulo DESC LIMIT ? OFFSET ?`,
      [seriesId, limit, offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM capitulos WHERE serie_id = ?`,
      [seriesId]
    );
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

export async function getAdminChapterById(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const chapterId = toPositiveInt(req.params.chapterId);

    if (!seriesId || !chapterId) {
      return res.status(400).json({ error: "ID invalido" });
    }

    const [rows] = await pool.query(
      `SELECT c.id, c.serie_id, c.numero_capitulo, c.numero_volumen, c.titulo, c.resumen, c.es_publicado, c.fecha_publicacion,
              s.tipo AS serie_tipo
       FROM capitulos c
       INNER JOIN series s ON s.id = c.serie_id
       WHERE c.id = ? AND c.serie_id = ?
       LIMIT 1`,
      [chapterId, seriesId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Capitulo no encontrado" });
    }

    const chapter = rows[0];

    if (chapter.serie_tipo === "novela") {
      const [textRows] = await pool.query(
        `SELECT formato, contenido, palabras, minutos_lectura
         FROM capitulo_texto
         WHERE capitulo_id = ?
         LIMIT 1`,
        [chapterId]
      );

      const text = textRows[0] || null;
      return res.json({
        success: true,
        data: {
          ...chapter,
          status: chapter.es_publicado ? "published" : "draft",
          content: text?.contenido || "",
          content_format: text?.formato || "markdown",
          words: Number(text?.palabras || 0),
          reading_minutes: Number(text?.minutos_lectura || 1),
          images: [],
        },
      });
    }

    const [assetRows] = await pool.query(
      `SELECT url, posicion
       FROM capitulo_assets
       WHERE capitulo_id = ? AND tipo_asset = 'imagen'
       ORDER BY posicion ASC`,
      [chapterId]
    );

    return res.json({
      success: true,
      data: {
        ...chapter,
        status: chapter.es_publicado ? "published" : "draft",
        images: assetRows.map((a) => a.url),
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteAdminChapter(req, res, next) {
  try {
    const seriesId = toPositiveInt(req.params.seriesId);
    const chapterId = toPositiveInt(req.params.chapterId);

    if (!seriesId || !chapterId) {
      return res.status(400).json({ error: "ID invalido" });
    }

    const [result] = await pool.query("DELETE FROM capitulos WHERE id = ? AND serie_id = ?", [chapterId, seriesId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Capitulo no encontrado" });
    }

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${seriesId}`,
      `v1:mangas:${seriesId}:chapters:*`,
      `v1:chapters:${chapterId}`,
    ]);

    return res.json({ success: true, message: "Capitulo eliminado" });
  } catch (error) {
    return next(error);
  }
}
