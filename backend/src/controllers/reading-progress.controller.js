import { pool } from "../db/mysql.js";
import { deleteByPatterns, getOrSetCache } from "../utils/cache.js";

const CACHE_TTL_PROGRESS = 120;

export async function updateReadingProgress(req, res, next) {
  const userId = req.user?.id;
  const chapterId = parseInt(req.params.chapterId);
  const progress = parseInt(req.body.progress) || 0;
  const currentPage = parseInt(req.body.current_page) >= 0 ? parseInt(req.body.current_page) : null;
  const scrollPos = parseInt(req.body.scroll_position) >= 0 ? parseInt(req.body.scroll_position) : null;

  if (!userId) return res.status(401).json({ error: "No autenticado" });
  if (isNaN(chapterId)) return res.status(400).json({ error: "chapterId inválido" });

  try {
    const connection = await pool.getConnection();

    try {
      await connection.query(
        `INSERT INTO progreso_lectura (usuario_id, capitulo_id, porcentaje, pagina_actual, scroll_posicion, ultima_actualizacion)
         VALUES (?, ?, ?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE
           porcentaje = VALUES(porcentaje),
           pagina_actual = COALESCE(VALUES(pagina_actual), pagina_actual),
           scroll_posicion = COALESCE(VALUES(scroll_posicion), scroll_posicion),
           ultima_actualizacion = NOW()`,
        [userId, chapterId, Math.min(100, Math.max(0, progress)), currentPage, scrollPos]
      );
    } catch {
      await connection.query(
        `INSERT INTO progreso_lectura (usuario_id, capitulo_id, porcentaje, ultima_actualizacion)
         VALUES (?, ?, ?, NOW())
         ON DUPLICATE KEY UPDATE
           porcentaje = VALUES(porcentaje),
           ultima_actualizacion = NOW()`,
        [userId, chapterId, Math.min(100, Math.max(0, progress))]
      );
    }

    await deleteByPatterns([`v1:user:${userId}:progress:*`]);
    connection.release();

    res.json({ success: true, chapter_id: chapterId, progress });
  } catch (error) {
    next(error);
  }
}

export async function getReadingProgress(req, res, next) {
  const userId = req.user?.id;
  const chapterId = parseInt(req.params.chapterId);

  if (!userId) return res.status(401).json({ error: "No autenticado" });
  if (isNaN(chapterId)) return res.status(400).json({ error: "chapterId inválido" });

  try {
    let rows;
    try {
      const [result] = await pool.query(
        `SELECT porcentaje, pagina_actual, scroll_posicion, ultima_actualizacion
         FROM progreso_lectura
         WHERE usuario_id = ? AND capitulo_id = ?`,
        [userId, chapterId]
      );
      rows = result;
    } catch {
      const [result] = await pool.query(
        `SELECT porcentaje, ultima_actualizacion
         FROM progreso_lectura
         WHERE usuario_id = ? AND capitulo_id = ?`,
        [userId, chapterId]
      );
      rows = result.map((r) => ({ ...r, pagina_actual: null, scroll_posicion: null }));
    }

    res.json({
      success: true,
      progress: rows.length > 0 ? rows[0].porcentaje : 0,
      current_page: rows.length > 0 ? rows[0].pagina_actual : null,
      scroll_position: rows.length > 0 ? rows[0].scroll_posicion : null,
      last_updated: rows.length > 0 ? rows[0].ultima_actualizacion : null,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserReadingHistory(req, res, next) {
  const userId = req.user?.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  if (!userId) return res.status(401).json({ error: "No autenticado" });

  try {
    const cacheKey = `v1:user:${userId}:progress:history:page=${page}:limit=${limit}`;
    const { data } = await getOrSetCache(cacheKey, CACHE_TTL_PROGRESS, async () => {
      let rows;
      try {
        const [result] = await pool.query(
          `SELECT s.id as serie_id, s.slug, s.titulo as serie_titulo, s.tipo, s.portada_url,
                  c.id, c.numero_capitulo, c.titulo as capitulo_titulo,
                  pl.porcentaje, pl.pagina_actual, pl.ultima_actualizacion
           FROM progreso_lectura pl
           JOIN capitulos c ON pl.capitulo_id = c.id
           JOIN series s ON c.serie_id = s.id
           WHERE pl.usuario_id = ?
           ORDER BY pl.ultima_actualizacion DESC LIMIT ? OFFSET ?`,
          [userId, limit, offset]
        );
        rows = result;
      } catch {
        const [result] = await pool.query(
          `SELECT s.id as serie_id, s.slug, s.titulo as serie_titulo, s.tipo, s.portada_url,
                  c.id, c.numero_capitulo, c.titulo as capitulo_titulo,
                  pl.porcentaje, pl.ultima_actualizacion
           FROM progreso_lectura pl
           JOIN capitulos c ON pl.capitulo_id = c.id
           JOIN series s ON c.serie_id = s.id
           WHERE pl.usuario_id = ?
           ORDER BY pl.ultima_actualizacion DESC LIMIT ? OFFSET ?`,
          [userId, limit, offset]
        );
        rows = result;
      }

      const [countRows] = await pool.query(
        `SELECT COUNT(*) as total FROM progreso_lectura WHERE usuario_id = ?`,
        [userId]
      );

      return {
        items: rows,
        total: Number(countRows[0]?.total || 0),
        page,
        limit,
      };
    });

    res.json(data);
  } catch (error) {
    next(error);
  }
}

export async function markSeriesAsRead(req, res, next) {
  const userId = req.user?.id;
  const seriesId = parseInt(req.params.seriesId);

  if (!userId) return res.status(401).json({ error: "No autenticado" });
  if (isNaN(seriesId)) return res.status(400).json({ error: "seriesId inválido" });

  try {
    const [chapters] = await pool.query(
      `SELECT c.id FROM capitulos c
       WHERE c.serie_id = ? AND c.es_publicado = 1
       ORDER BY c.numero_capitulo ASC`,
      [seriesId]
    );

    const chapterIds = chapters.map((c) => c.id);

    if (chapterIds.length === 0) {
      return res.status(404).json({ error: "Serie sin capítulos publicados" });
    }

    const connection = await pool.getConnection();

    for (const chapterId of chapterIds) {
      try {
        await connection.query(
          `INSERT INTO progreso_lectura (usuario_id, capitulo_id, porcentaje, ultima_actualizacion)
           VALUES (?, ?, 100, NOW())
           ON DUPLICATE KEY UPDATE
             porcentaje = 100,
             ultima_actualizacion = NOW()`,
          [userId, chapterId]
        );
      } catch {
        // skip individual failure
      }
    }

    await deleteByPatterns([`v1:user:${userId}:progress:*`]);
    connection.release();

    res.json({ success: true, chapters_marked: chapterIds.length });
  } catch (error) {
    next(error);
  }
}
