import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

function toPositiveInt(value) {
  const num = parseInt(value, 10);
  return (isNaN(num) || num <= 0) ? null : num;
}

function toChapterNumber(value) {
  const num = parseFloat(value);
  return (isNaN(num) || num < 0) ? null : num;
}

export async function createComicChapterFromDashboard(req, res, next) {
  const comicId = toPositiveInt(req.params.comicId);
  const chapterNumber = toChapterNumber(req.body.chapter_number);
  const images = req.body.images; // Array of { url, order } or strings

  if (!comicId) return res.status(400).json({ error: "comicId invalido" });
  if (chapterNumber === null) return res.status(400).json({ error: "chapter_number obligatorio" });
  if (!Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ error: "Array de imágenes es obligatorio" });
  }

  const title = String(req.body.title || `Capítulo ${chapterNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim() : null;
  const status = req.body.status === "draft" ? "draft" : "published";
  const isPublished = status === "published" ? 1 : 0;
  
  const publicationDate = req.body.publish_at && !isNaN(new Date(req.body.publish_at).getTime())
    ? new Date(req.body.publish_at) 
    : new Date();

  let connection;
  let chapterId;
  let created = false;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [seriesRows] = await connection.query(
      "SELECT id, tipo FROM series WHERE id = ? LIMIT 1 FOR UPDATE",
      [comicId]
    );

    if (seriesRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Serie(Cómic) no encontrada" });
    }

    if (seriesRows[0].tipo !== "manga") {
      await connection.rollback();
      return res.status(400).json({ error: "La serie indicada no es de tipo manga" });
    }

    const [existingRows] = await connection.query(
      `SELECT id FROM capitulos WHERE serie_id = ? AND numero_capitulo = ? LIMIT 1 FOR UPDATE`,
      [comicId, chapterNumber]
    );

    if (existingRows.length > 0) {
      chapterId = Number(existingRows[0].id);
      await connection.query(
        `UPDATE capitulos SET titulo = ?, resumen = ?, es_publicado = ?, fecha_publicacion = ? WHERE id = ?`,
        [title, summary, isPublished, publicationDate, chapterId]
      );
    } else {
      const [insertResult] = await connection.query(
        `INSERT INTO capitulos (serie_id, numero_capitulo, titulo, resumen, es_publicado, fecha_publicacion, payload_json) 
         VALUES (?, ?, ?, ?, ?, ?, '{"source": "dashboard", "kind": "comic_chapter"}')`,
        [comicId, chapterNumber, title, summary, isPublished, publicationDate]
      );
      chapterId = Number(insertResult.insertId);
      created = true;
    }

    // Limpiar contenido de texto previo si lo hubiera (por error) y repopular assets
    await connection.query("DELETE FROM capitulo_texto WHERE capitulo_id = ?", [chapterId]);
    await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);

    // Insertar las imagenes
    const assetValues = images.map((img, i) => {
      const url = typeof img === 'string' ? img : img.url;
      const position = typeof img === 'string' ? i + 1 : (Number(img.order) > 0 ? Number(img.order) : i + 1);
      return [chapterId, 'imagen', url, position];
    });

    if(assetValues.length > 0) {
      await connection.query(
        `INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES ?`,
        [assetValues]
      );
    }

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${comicId}`,
      `v1:mangas:${comicId}:chapters:*`,
      `v1:chapters:${chapterId}`,
    ]);

    res.status(created ? 201 : 200).json({
      success: true,
      id: chapterId,
      comic_id: comicId,
      chapter_number: chapterNumber,
      status,
      total_images: images.length
    });

  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

export async function updateComicChapterFromDashboard(req, res, next) {
  const comicId = toPositiveInt(req.params.comicId);
  const chapterId = toPositiveInt(req.params.chapterId);
  const chapterNumber = toChapterNumber(req.body.chapter_number);
  const images = req.body.images;

  if (!comicId || !chapterId) return res.status(400).json({ error: "ID invalido" });
  if (chapterNumber === null) return res.status(400).json({ error: "chapter_number obligatorio" });
  if (!Array.isArray(images) || images.length === 0) {
    return res.status(400).json({ error: "Array de imágenes es obligatorio" });
  }

  const title = String(req.body.title || `Capítulo ${chapterNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim() : null;
  const status = req.body.status === "draft" ? "draft" : "published";
  const isPublished = status === "published" ? 1 : 0;

  const publicationDate = req.body.publish_at && !isNaN(new Date(req.body.publish_at).getTime())
    ? new Date(req.body.publish_at)
    : new Date();

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [chapterRows] = await connection.query(
      `SELECT c.id
       FROM capitulos c
       INNER JOIN series s ON s.id = c.serie_id
       WHERE c.id = ? AND c.serie_id = ? AND s.tipo = 'manga'
       LIMIT 1
       FOR UPDATE`,
      [chapterId, comicId]
    );

    if (chapterRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Capitulo de manga no encontrado" });
    }

    await connection.query(
      `UPDATE capitulos
       SET numero_capitulo = ?, titulo = ?, resumen = ?, es_publicado = ?, fecha_publicacion = ?
       WHERE id = ?`,
      [chapterNumber, title, summary, isPublished, publicationDate, chapterId]
    );

    await connection.query("DELETE FROM capitulo_texto WHERE capitulo_id = ?", [chapterId]);
    await connection.query("DELETE FROM capitulo_assets WHERE capitulo_id = ?", [chapterId]);

    const assetValues = images.map((img, i) => {
      const url = typeof img === "string" ? img : img.url;
      const position = typeof img === "string" ? i + 1 : (Number(img.order) > 0 ? Number(img.order) : i + 1);
      return [chapterId, "imagen", url, position];
    });

    await connection.query(
      `INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES ?`,
      [assetValues]
    );

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${comicId}`,
      `v1:mangas:${comicId}:chapters:*`,
      `v1:chapters:${chapterId}`,
    ]);

    return res.json({
      success: true,
      id: chapterId,
      comic_id: comicId,
      chapter_number: chapterNumber,
      status,
      total_images: images.length,
    });
  } catch (error) {
    if (connection) await connection.rollback();

    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ya existe un capitulo con ese numero" });
    }

    return next(error);
  } finally {
    if (connection) connection.release();
  }
}
