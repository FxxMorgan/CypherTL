import { pool } from "../db/mysql.js";
import { deleteByPatterns, getOrSetCache } from "../utils/cache.js";

const CACHE_TTL_CHAPTER_DETAIL = 900;

function toPositiveInt(value) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function toChapterNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function sanitizePages(pages) {
  if (!Array.isArray(pages) || pages.length === 0) {
    return null;
  }

  const sanitized = pages
    .map((item) => String(item || "").trim())
    .filter(Boolean);

  if (sanitized.length === 0) {
    return null;
  }

  const invalid = sanitized.find((url) => !/^https?:\/\//i.test(url));
  if (invalid) {
    return null;
  }

  return sanitized;
}

async function insertPageAssets(connection, chapterId, pages) {
  const chunkSize = 200;
  for (let start = 0; start < pages.length; start += chunkSize) {
    const chunk = pages.slice(start, start + chunkSize);
    const rows = chunk.map((url, index) => [chapterId, "imagen", url, start + index + 1]);

    await connection.query(
      "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES ?",
      [rows]
    );
  }
}

export async function getChapterById(req, res, next) {
  try {
    const chapterId = toPositiveInt(req.params.id);
    if (!chapterId) {
      return res.status(400).json({ error: "id invalido" });
    }

    const cacheKey = `v1:chapters:${chapterId}`;

    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_CHAPTER_DETAIL, async () => {
      const [chapterRows] = await pool.query(
        `
          SELECT
            c.id,
            c.serie_id,
            c.numero_capitulo,
            c.numero_volumen,
            c.titulo,
            c.resumen,
            c.fecha_publicacion,
            c.created_at,
            c.updated_at,
            s.titulo AS serie_titulo,
            s.tipo AS serie_tipo
          FROM capitulos c
          INNER JOIN series s ON s.id = c.serie_id
          WHERE c.id = ?
            AND c.es_publicado = 1
            AND s.es_publica = 1
          LIMIT 1
        `,
        [chapterId]
      );

      if (chapterRows.length === 0) {
        return null;
      }

      const chapter = chapterRows[0];

      if (chapter.serie_tipo === "novela") {
        const [textRows] = await pool.query(
          `
            SELECT
              formato,
              contenido,
              palabras,
              minutos_lectura
            FROM capitulo_texto
            WHERE capitulo_id = ?
            LIMIT 1
          `,
          [chapterId]
        );

        const textContent = textRows[0] || null;

        return {
          ...chapter,
          pages: [],
          assets: [],
          content: textContent?.contenido || "",
          content_format: textContent?.formato || "markdown",
          words: Number(textContent?.palabras || 0),
          reading_minutes: Number(textContent?.minutos_lectura || 1),
        };
      }

      const [assetRows] = await pool.query(
        `
          SELECT
            tipo_asset,
            url,
            posicion,
            mime_type,
            duracion_segundos,
            ancho,
            alto
          FROM capitulo_assets
          WHERE capitulo_id = ?
          ORDER BY posicion ASC
        `,
        [chapterId]
      );

      const pages = assetRows
        .filter((asset) => asset.tipo_asset === "imagen")
        .map((asset) => asset.url);

      return {
        ...chapter,
        pages,
        assets: assetRows,
      };
    });

    if (!data) {
      return res.status(404).json({ error: "Capitulo no encontrado" });
    }

    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getChapterByMangaAndNumero(req, res, next) {
  try {
    const serieId = toPositiveInt(req.params.serieId);
    const chapterNumber = toChapterNumber(req.params.numero);

    if (!serieId) {
      return res.status(400).json({ error: "serieId invalido" });
    }
    if (!chapterNumber) {
      return res.status(400).json({ error: "numero de capitulo invalido" });
    }

    const cacheKey = `v1:chapters:by-series:${serieId}:${chapterNumber}`;

    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_CHAPTER_DETAIL, async () => {
      const [chapterRows] = await pool.query(
        `
          SELECT
            c.id,
            c.serie_id,
            c.numero_capitulo,
            c.numero_volumen,
            c.titulo,
            c.resumen,
            c.fecha_publicacion,
            c.created_at,
            c.updated_at,
            s.titulo AS serie_titulo,
            s.tipo AS serie_tipo
          FROM capitulos c
          INNER JOIN series s ON s.id = c.serie_id
          WHERE c.serie_id = ?
            AND c.numero_capitulo = ?
            AND c.es_publicado = 1
            AND s.es_publica = 1
          LIMIT 1
        `,
        [serieId, chapterNumber]
      );

      if (chapterRows.length === 0) {
        return null;
      }

      const chapter = chapterRows[0];

      if (chapter.serie_tipo === "novela") {
        const [textRows] = await pool.query(
          `
            SELECT
              formato,
              contenido,
              palabras,
              minutos_lectura
            FROM capitulo_texto
            WHERE capitulo_id = ?
            LIMIT 1
          `,
          [chapter.id]
        );

        const textContent = textRows[0] || null;

        return {
          ...chapter,
          pages: [],
          assets: [],
          content: textContent?.contenido || "",
          content_format: textContent?.formato || "markdown",
          words: Number(textContent?.palabras || 0),
          reading_minutes: Number(textContent?.minutos_lectura || 1),
        };
      }

      const [assetRows] = await pool.query(
        `
          SELECT
            tipo_asset,
            url,
            posicion,
            mime_type,
            duracion_segundos,
            ancho,
            alto
          FROM capitulo_assets
          WHERE capitulo_id = ?
          ORDER BY posicion ASC
        `,
        [chapter.id]
      );

      const pages = assetRows
        .filter((asset) => asset.tipo_asset === "imagen")
        .map((asset) => asset.url);

      return {
        ...chapter,
        pages,
        assets: assetRows,
      };
    });

    if (!data) {
      return res.status(404).json({ error: "Capitulo no encontrado" });
    }

    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function createChapter(req, res, next) {
  const mangaId = toPositiveInt(req.body.manga_id);
  const chapterNumber = toChapterNumber(req.body.chapter_number);
  const pages = sanitizePages(req.body.pages);

  if (!mangaId) {
    return res.status(400).json({ error: "manga_id es obligatorio" });
  }

  if (!chapterNumber) {
    return res.status(400).json({ error: "chapter_number es obligatorio" });
  }

  if (!pages) {
    return res.status(400).json({ error: "pages debe ser un arreglo de URLs absolutas" });
  }

  const title = String(req.body.title || `Capitulo ${chapterNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim() : null;
  const payloadJson = JSON.stringify({ pages_count: pages.length, source: "uploader" });

  let connection;
  let chapterId;
  let wasCreated = false;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [seriesRows] = await connection.query("SELECT id, tipo FROM series WHERE id = ? LIMIT 1", [mangaId]);
    if (seriesRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Manga no encontrado" });
    }

    if (seriesRows[0].tipo === "novela") {
      await connection.rollback();
      return res.status(400).json({
        error: "Para capitulos de novela usa POST /v1/admin/novels/:novelId/chapters",
      });
    }

    const [existingRows] = await connection.query(
      `
        SELECT id
        FROM capitulos
        WHERE serie_id = ? AND numero_capitulo = ?
        LIMIT 1
        FOR UPDATE
      `,
      [mangaId, chapterNumber]
    );

    if (existingRows.length > 0) {
      chapterId = Number(existingRows[0].id);
      await connection.query(
        `
          UPDATE capitulos
          SET
            titulo = ?,
            resumen = ?,
            es_publicado = 1,
            fecha_publicacion = CURRENT_TIMESTAMP(3),
            payload_json = ?
          WHERE id = ?
        `,
        [title, summary, payloadJson, chapterId]
      );

      await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);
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
          ) VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP(3), ?)
        `,
        [mangaId, chapterNumber, title, summary, payloadJson]
      );

      chapterId = Number(insertResult.insertId);
      wasCreated = true;
    }

    await insertPageAssets(connection, chapterId, pages);
    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${mangaId}`,
      `v1:mangas:${mangaId}:chapters:*`,
      `v1:chapters:${chapterId}`,
    ]);

    return res.status(wasCreated ? 201 : 200).json({
      id: chapterId,
      manga_id: mangaId,
      chapter_number: chapterNumber,
      pages_count: pages.length,
      series_type: seriesRows[0].tipo,
      created: wasCreated,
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
