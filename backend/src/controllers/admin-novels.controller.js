import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

const VALID_TEXT_FORMATS = new Set(["plain", "markdown", "html"]);
const VALID_STATUSES = new Set(["draft", "published"]);

function toPositiveInt(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function toChapterNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function sanitizeText(value) {
  const text = String(value ?? "").trim();
  if (!text) {
    return null;
  }

  if (text.length > 1500000) {
    return null;
  }

  return text;
}

function normalizeTextFormat(value) {
  const normalized = String(value || "markdown").trim().toLowerCase();
  return VALID_TEXT_FORMATS.has(normalized) ? normalized : "markdown";
}

function normalizeStatus(value) {
  const normalized = String(value || "draft").trim().toLowerCase();
  return VALID_STATUSES.has(normalized) ? normalized : "draft";
}

function estimateWords(content, format) {
  const plainText = format === "html" ? content.replace(/<[^>]+>/g, " ") : content;
  const words = plainText
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;

  return words;
}

function toPublicationDate(publishAtRaw) {
  if (!publishAtRaw) {
    return new Date();
  }

  const parsed = new Date(publishAtRaw);
  if (Number.isNaN(parsed.getTime())) {
    return new Date();
  }

  return parsed;
}

export async function createNovelChapterFromDashboard(req, res, next) {
  const novelId = toPositiveInt(req.params.novelId);
  const chapterNumber = toChapterNumber(req.body.chapter_number);
  const content = sanitizeText(req.body.content);

  if (!novelId) {
    return res.status(400).json({ error: "novelId invalido" });
  }

  if (!chapterNumber) {
    return res.status(400).json({ error: "chapter_number es obligatorio" });
  }

  if (!content) {
    return res.status(400).json({ error: "content es obligatorio" });
  }

  const title = String(req.body.title || `Capitulo ${chapterNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim() : null;
  const textFormat = normalizeTextFormat(req.body.content_format);
  const status = normalizeStatus(req.body.status);

  const isPublished = status === "published" ? 1 : 0;
  const publicationDate = toPublicationDate(req.body.publish_at);
  const words = estimateWords(content, textFormat);
  const readingMinutes = Math.max(1, Math.ceil(words / 220));
  const payloadJson = JSON.stringify({
    source: "dashboard",
    kind: "novel_chapter",
    text_format: textFormat,
  });

  let connection;
  let chapterId;
  let created = false;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [seriesRows] = await connection.query(
      "SELECT id, tipo FROM series WHERE id = ? LIMIT 1 FOR UPDATE",
      [novelId]
    );

    if (seriesRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Novela no encontrada" });
    }

    if (seriesRows[0].tipo !== "novela") {
      await connection.rollback();
      return res.status(400).json({ error: "La serie indicada no es de tipo novela" });
    }

    const [existingRows] = await connection.query(
      `
        SELECT id
        FROM capitulos
        WHERE serie_id = ? AND numero_capitulo = ?
        LIMIT 1
        FOR UPDATE
      `,
      [novelId, chapterNumber]
    );

    if (existingRows.length > 0) {
      chapterId = Number(existingRows[0].id);
      await connection.query(
        `
          UPDATE capitulos
          SET
            titulo = ?,
            resumen = ?,
            es_publicado = ?,
            fecha_publicacion = ?,
            payload_json = ?
          WHERE id = ?
        `,
        [title, summary, isPublished, publicationDate, payloadJson, chapterId]
      );
    } else {
      const [insertResult] = await connection.query(
        `
          INSERT INTO capitulos (
            serie_id,
            numero_capitulo,
            titulo,
            resumen,
            es_publicado,
            fecha_publicacion,
            payload_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [novelId, chapterNumber, title, summary, isPublished, publicationDate, payloadJson]
      );

      chapterId = Number(insertResult.insertId);
      created = true;
    }

    await connection.query(
      `
        INSERT INTO capitulo_texto (
          capitulo_id,
          formato,
          contenido,
          palabras,
          minutos_lectura
        ) VALUES (?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          formato = VALUES(formato),
          contenido = VALUES(contenido),
          palabras = VALUES(palabras),
          minutos_lectura = VALUES(minutos_lectura)
      `,
      [chapterId, textFormat, content, words, readingMinutes]
    );

    await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${novelId}`,
      `v1:mangas:${novelId}:chapters:*`,
      `v1:chapters:${chapterId}`,
      `v1:chapters:by-series:${novelId}:*`,
    ]);

    return res.status(created ? 201 : 200).json({
      id: chapterId,
      novel_id: novelId,
      chapter_number: chapterNumber,
      status,
      content_format: textFormat,
      words,
      reading_minutes: readingMinutes,
      created,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // noop
      }
    }
    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

export async function updateNovelChapterFromDashboard(req, res, next) {
  const novelId = toPositiveInt(req.params.novelId);
  const chapterId = toPositiveInt(req.params.chapterId);
  const chapterNumber = toChapterNumber(req.body.chapter_number);
  const content = sanitizeText(req.body.content);

  if (!novelId || !chapterId) {
    return res.status(400).json({ error: "ID invalido" });
  }

  if (!chapterNumber) {
    return res.status(400).json({ error: "chapter_number es obligatorio" });
  }

  if (!content) {
    return res.status(400).json({ error: "content es obligatorio" });
  }

  const title = String(req.body.title || `Capitulo ${chapterNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim() : null;
  const textFormat = normalizeTextFormat(req.body.content_format);
  const status = normalizeStatus(req.body.status);

  const isPublished = status === "published" ? 1 : 0;
  const publicationDate = toPublicationDate(req.body.publish_at);
  const words = estimateWords(content, textFormat);
  const readingMinutes = Math.max(1, Math.ceil(words / 220));
  const payloadJson = JSON.stringify({
    source: "dashboard",
    kind: "novel_chapter",
    text_format: textFormat,
  });

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [chapterRows] = await connection.query(
      `SELECT c.id
       FROM capitulos c
       INNER JOIN series s ON s.id = c.serie_id
       WHERE c.id = ? AND c.serie_id = ? AND s.tipo = 'novela'
       LIMIT 1
       FOR UPDATE`,
      [chapterId, novelId]
    );

    if (chapterRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Capitulo de novela no encontrado" });
    }

    await connection.query(
      `UPDATE capitulos
       SET numero_capitulo = ?, titulo = ?, resumen = ?, es_publicado = ?, fecha_publicacion = ?, payload_json = ?
       WHERE id = ?`,
      [chapterNumber, title, summary, isPublished, publicationDate, payloadJson, chapterId]
    );

    await connection.query(
      `INSERT INTO capitulo_texto (capitulo_id, formato, contenido, palabras, minutos_lectura)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         formato = VALUES(formato),
         contenido = VALUES(contenido),
         palabras = VALUES(palabras),
         minutos_lectura = VALUES(minutos_lectura)`,
      [chapterId, textFormat, content, words, readingMinutes]
    );

    await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${novelId}`,
      `v1:mangas:${novelId}:chapters:*`,
      `v1:chapters:${chapterId}`,
      `v1:chapters:by-series:${novelId}:*`,
    ]);

    return res.json({
      success: true,
      id: chapterId,
      novel_id: novelId,
      chapter_number: chapterNumber,
      status,
      content_format: textFormat,
      words,
      reading_minutes: readingMinutes,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch {
        // noop
      }
    }

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ya existe un capitulo con ese numero" });
    }

    return next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
