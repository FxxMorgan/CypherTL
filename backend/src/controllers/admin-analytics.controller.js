import { pool } from "../db/mysql.js";

/** GET /v1/admin/analytics */
export async function getAnalytics(req, res, next) {
  try {
    const connection = await pool.getConnection();

    try {
      // General metrics
      const [[users]] = await connection.query("SELECT COUNT(*) as cnt FROM usuarios");
      const [[series]] = await connection.query("SELECT COUNT(*) as cnt FROM series");
      const [[chapters]] = await connection.query("SELECT COUNT(*) as cnt FROM capitulos");
      const [[comments]] = await connection.query("SELECT COUNT(*) as cnt FROM comentarios");

      // Users in last 7 days
      const [[recentUsers]] = await connection.query(
        "SELECT COUNT(*) as cnt FROM usuarios WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)"
      );

      // Top series by total chapters
      const [topSeries] = await connection.query(
        `SELECT s.id, s.titulo, COUNT(c.id) as chapters_count
         FROM series s
         LEFT JOIN capitulos c ON s.id = c.serie_id
         GROUP BY s.id
         ORDER BY chapters_count DESC
         LIMIT 5`
      );

      // Top active scans
      const [topScans] = await connection.query(
        `SELECT sc.id, sc.nombre, COUNT(s.id) as series_count
         FROM scans sc
         LEFT JOIN series s ON sc.id = s.scan_id
         GROUP BY sc.id
         ORDER BY series_count DESC
         LIMIT 5`
      );

      // Recent comments
      const [recentComments] = await connection.query(
        `SELECT c.id, c.contenido, u.nombre_visible, s.titulo as serie_titulo, c.fecha_creacion
         FROM comentarios c
         JOIN usuarios u ON c.usuario_id = u.id
         JOIN capitulos cap ON c.capitulo_id = cap.id
         JOIN series s ON cap.serie_id = s.id
         ORDER BY c.fecha_creacion DESC
         LIMIT 5`
      );

      connection.release();

      return res.json({
        success: true,
        metrics: {
          total_users: users.cnt,
          recent_users: recentUsers.cnt,
          total_series: series.cnt,
          total_chapters: chapters.cnt,
          total_comments: comments.cnt,
        },
        top_series: topSeries,
        top_scans: topScans,
        recent_comments: recentComments,
      });

    } catch (err) {
      connection.release();
      throw err;
    }
  } catch (err) {
    next(err);
  }
}
