import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

function toPositiveInt(value) {
  const num = parseInt(value, 10);
  return (isNaN(num) || num <= 0) ? null : num;
}

function toEpisodeNumber(value) {
  const num = parseFloat(value);
  return (isNaN(num) || num < 0) ? null : num;
}

/**
 * POST /admin/anime/:animeId/episodes
 * Body: { episode_number, title?, summary?, video_url, thumbnail_url?, duration?, status?, publish_at? }
 * video_url puede ser .m3u8 (HLS), .mp4, o cualquier URL directa
 */
export async function createAnimeEpisodeFromDashboard(req, res, next) {
  const animeId = toPositiveInt(req.params.animeId);
  const episodeNumber = toEpisodeNumber(req.body.episode_number);
  // Accept both video_url (new) and m3u8_url (legacy) field names
  const videoUrl = String(req.body.video_url || req.body.m3u8_url || "").trim();

  if (!animeId) return res.status(400).json({ error: "animeId inválido" });
  if (episodeNumber === null) return res.status(400).json({ error: "episode_number obligatorio" });
  if (!videoUrl) return res.status(400).json({ error: "video_url obligatorio (m3u8 o mp4)" });

  const title = String(req.body.title || `Episodio ${episodeNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim().slice(0, 2000) : null;
  const thumbnailUrl = req.body.thumbnail_url ? String(req.body.thumbnail_url).trim() : null;
  const duration = toPositiveInt(req.body.duration) || 24;
  const status = req.body.status === "draft" ? "draft" : "published";
  const isPublished = status === "published" ? 1 : 0;

  const publicationDate = req.body.publish_at && !isNaN(new Date(req.body.publish_at).getTime())
    ? new Date(req.body.publish_at)
    : new Date();

  // Auto-detect asset type from URL
  const isHls = videoUrl.includes(".m3u8");
  const assetTipo = isHls ? "video_hls" : "video_mp4";

  const payloadJson = JSON.stringify({
    source: "dashboard",
    kind: "anime_episode",
    video_type: assetTipo,
    duration_minutes: duration,
  });

  let connection;
  let episodeId;
  let created = false;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [seriesRows] = await connection.query(
      "SELECT id, tipo FROM series WHERE id = ? LIMIT 1 FOR UPDATE",
      [animeId]
    );

    if (seriesRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Serie(Anime) no encontrada" });
    }

    if (seriesRows[0].tipo !== "anime") {
      await connection.rollback();
      return res.status(400).json({ error: "La serie indicada no es de tipo anime" });
    }

    const [existingRows] = await connection.query(
      "SELECT id FROM capitulos WHERE serie_id = ? AND numero_capitulo = ? LIMIT 1 FOR UPDATE",
      [animeId, episodeNumber]
    );

    if (existingRows.length > 0) {
      episodeId = Number(existingRows[0].id);
      await connection.query(
        "UPDATE capitulos SET titulo = ?, resumen = ?, es_publicado = ?, fecha_publicacion = ?, payload_json = ? WHERE id = ?",
        [title, summary, isPublished, publicationDate, payloadJson, episodeId]
      );
    } else {
      const [insertResult] = await connection.query(
        `INSERT INTO capitulos (serie_id, numero_capitulo, titulo, resumen, es_publicado, fecha_publicacion, payload_json)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [animeId, episodeNumber, title, summary, isPublished, publicationDate, payloadJson]
      );
      episodeId = Number(insertResult.insertId);
      created = true;
    }

    // Clear old video+thumbnail assets and re-insert
    await connection.query(
      "DELETE FROM capitulo_assets WHERE capitulo_id = ? AND tipo_asset IN ('video_hls', 'video_mp4', 'thumbnail')",
      [episodeId]
    );

    await connection.query(
      "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, ?, ?, 0)",
      [episodeId, assetTipo, videoUrl]
    );

    if (thumbnailUrl) {
      await connection.query(
        "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, 'thumbnail', ?, 1)",
        [episodeId, thumbnailUrl]
      );
    }

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${animeId}`,
      `v1:mangas:${animeId}:chapters:*`,
      `v1:chapters:${episodeId}`,
    ]);

    res.status(created ? 201 : 200).json({
      success: true,
      id: episodeId,
      anime_id: animeId,
      episode_number: episodeNumber,
      video_url: videoUrl,
      video_type: assetTipo,
      duration_minutes: duration,
      status,
      created,
    });

  } catch (error) {
    if (connection) await connection.rollback();
    next(error);
  } finally {
    if (connection) connection.release();
  }
}

/**
 * PUT /admin/anime/:animeId/episodes/:chapterId
 */
export async function updateAnimeEpisodeFromDashboard(req, res, next) {
  const animeId = toPositiveInt(req.params.animeId);
  const chapterId = toPositiveInt(req.params.chapterId);
  if (!animeId || !chapterId) return res.status(400).json({ error: "IDs inválidos" });

  const episodeNumber = toEpisodeNumber(req.body.episode_number);
  if (episodeNumber === null) return res.status(400).json({ error: "episode_number es obligatorio" });

  const videoUrl = String(req.body.video_url || req.body.m3u8_url || "").trim();
  if (!videoUrl) return res.status(400).json({ error: "video_url es obligatorio" });

  const title = String(req.body.title || `Episodio ${episodeNumber}`).trim();
  const summary = req.body.summary ? String(req.body.summary).trim().slice(0, 2000) : null;
  const thumbnailUrl = req.body.thumbnail_url ? String(req.body.thumbnail_url).trim() : null;
  const duration = toPositiveInt(req.body.duration) || 24;
  const status = req.body.status === "draft" ? "draft" : "published";
  const isPublished = status === "published" ? 1 : 0;

  const publicationDate = req.body.publish_at && !isNaN(new Date(req.body.publish_at).getTime())
    ? new Date(req.body.publish_at)
    : new Date();

  const isHls = videoUrl.includes(".m3u8");
  const assetTipo = isHls ? "video_hls" : "video_mp4";

  const payloadJson = JSON.stringify({
    source: "dashboard",
    kind: "anime_episode",
    video_type: assetTipo,
    duration_minutes: duration,
  });

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [chapterRows] = await connection.query(
      `SELECT c.id FROM capitulos c
       INNER JOIN series s ON s.id = c.serie_id
       WHERE c.id = ? AND c.serie_id = ? AND s.tipo = 'anime'
       LIMIT 1 FOR UPDATE`,
      [chapterId, animeId]
    );

    if (chapterRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: "Episodio no encontrado" });
    }

    await connection.query(
      `UPDATE capitulos
       SET numero_capitulo = ?, titulo = ?, resumen = ?, es_publicado = ?, fecha_publicacion = ?, payload_json = ?
       WHERE id = ?`,
      [episodeNumber, title, summary, isPublished, publicationDate, payloadJson, chapterId]
    );

    await connection.query(
      "DELETE FROM capitulo_assets WHERE capitulo_id = ? AND tipo_asset IN ('video_hls', 'video_mp4', 'thumbnail')",
      [chapterId]
    );

    await connection.query(
      "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, ?, ?, 0)",
      [chapterId, assetTipo, videoUrl]
    );

    if (thumbnailUrl) {
      await connection.query(
        "INSERT INTO capitulo_assets (capitulo_id, tipo_asset, url, posicion) VALUES (?, 'thumbnail', ?, 1)",
        [chapterId, thumbnailUrl]
      );
    }

    await connection.commit();

    await deleteByPatterns([
      "v1:mangas:list:*",
      `v1:mangas:${animeId}`,
      `v1:mangas:${animeId}:chapters:*`,
      `v1:chapters:${chapterId}`,
    ]);

    return res.json({
      success: true,
      id: chapterId,
      anime_id: animeId,
      episode_number: episodeNumber,
      video_url: videoUrl,
      video_type: assetTipo,
      status,
    });
  } catch (error) {
    if (connection) await connection.rollback();
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Ya existe un episodio con ese número" });
    }
    return next(error);
  } finally {
    if (connection) connection.release();
  }
}

export async function getAnimeEpisodes(req, res, next) {
  try {
    const animeId = parseInt(req.params.animeId);
    if (isNaN(animeId)) return res.status(400).json({ error: "ID de serie inválido" });

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const [rows] = await pool.query(
      `SELECT c.id, c.numero_capitulo, c.titulo, c.resumen, c.es_publicado, c.fecha_publicacion,
              (SELECT a.url FROM capitulo_assets a
               WHERE a.capitulo_id = c.id AND a.tipo_asset IN ('video_hls','video_mp4')
               ORDER BY a.posicion ASC LIMIT 1) AS video_url,
              (SELECT a.tipo_asset FROM capitulo_assets a
               WHERE a.capitulo_id = c.id AND a.tipo_asset IN ('video_hls','video_mp4')
               ORDER BY a.posicion ASC LIMIT 1) AS video_type,
              (SELECT a.url FROM capitulo_assets a
               WHERE a.capitulo_id = c.id AND a.tipo_asset = 'thumbnail'
               ORDER BY a.posicion ASC LIMIT 1) AS thumbnail_url
       FROM capitulos c
       WHERE c.serie_id = ?
       ORDER BY c.numero_capitulo ASC LIMIT ? OFFSET ?`,
      [animeId, limit, offset]
    );

    const [countRows] = await pool.query(
      "SELECT COUNT(*) as total FROM capitulos WHERE serie_id = ?",
      [animeId]
    );

    return res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0].total,
        page,
        limit,
        totalPages: Math.ceil(countRows[0].total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}
