import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";

export async function addBookmark(req, res, next) {
  const userId = req.user?.id;
  const seriesId = parseInt(req.params.seriesId);

  if (!userId) return res.status(401).json({ error: "No autenticado" });
  if (isNaN(seriesId)) return res.status(400).json({ error: "seriesId inválido" });

  try {
    const connection = await pool.getConnection();
    
    await connection.query(
      `INSERT IGNORE INTO favoritos (usuario_id, serie_id, fecha_agregado)
       VALUES (?, ?, NOW())`,
      [userId, seriesId]
    );

    await deleteByPatterns([`v1:user:${userId}:bookmarks:*`]);
    connection.release();

    res.status(201).json({ success: true, series_id: seriesId });
  } catch (error) {
    next(error);
  }
}

export async function removeBookmark(req, res, next) {
  const userId = req.user?.id;
  const seriesId = parseInt(req.params.seriesId);

  if (!userId) return res.status(401).json({ error: "No autenticado" });
  if (isNaN(seriesId)) return res.status(400).json({ error: "seriesId inválido" });

  try {
    const connection = await pool.getConnection();
    
    await connection.query(
      `DELETE FROM favoritos WHERE usuario_id = ? AND serie_id = ?`,
      [userId, seriesId]
    );

    await deleteByPatterns([`v1:user:${userId}:bookmarks:*`]);
    connection.release();

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function getUserBookmarks(req, res, next) {
  const userId = req.user?.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  if (!userId) return res.status(401).json({ error: "No autenticado" });

  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.titulo, s.slug, s.portada_url, s.tipo, s.estado, f.fecha_agregado
       FROM favoritos f
       JOIN series s ON f.serie_id = s.id
       WHERE f.usuario_id = ?
       ORDER BY f.fecha_agregado DESC LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM favoritos WHERE usuario_id = ?`,
      [userId]
    );

    res.json({
      success: true,
      data: rows,
      pagination: {
        total: countRows[0].total,
        page,
        limit
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getBookmarkStatus(req, res, next) {
  const userId = req.user?.id;
  const seriesId = parseInt(req.params.seriesId);

  if (isNaN(seriesId)) return res.status(400).json({ error: "seriesId inválido" });
  if (!userId) return res.json({ success: true, bookmarked: false });

  try {
    const [rows] = await pool.query(
      `SELECT 1 AS found FROM favoritos WHERE usuario_id = ? AND serie_id = ? LIMIT 1`,
      [userId, seriesId]
    );

    return res.json({ success: true, bookmarked: rows.length > 0 });
  } catch (error) {
    next(error);
  }
}
