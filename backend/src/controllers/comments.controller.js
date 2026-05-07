import { pool } from "../db/mysql.js";
import { deleteByPatterns } from "../utils/cache.js";
import { evaluateAndGrantBadges } from "../utils/badge-engine.js";

export async function addComment(req, res, next) {
  const chapterId = parseInt(req.params.chapterId);
  const userId = req.user?.id || null;
  const content = String(req.body.content || "").trim();
  const isAnonymous = req.body.is_anonymous === true ? 1 : 0;
  const parentId = parseInt(req.body.parent_id) || null;

  if (isNaN(chapterId)) return res.status(400).json({ error: "chapterId inválido" });
  if (content.length < 3) return res.status(400).json({ error: "Comentario muy corto" });
  if (content.length > 5000) return res.status(400).json({ error: "Comentario muy largo" });

  try {
    const connection = await pool.getConnection();
    
    const [result] = await connection.query(
      `INSERT INTO comentarios (capitulo_id, usuario_id, contenido, es_anonimo, es_aprobado, parent_id)
       VALUES (?, ?, ?, ?, 1, ?)`,
      [chapterId, userId, content, isAnonymous, parentId]
    );

    await deleteByPatterns([`v1:chapters:${chapterId}:comments:*`]);
    connection.release();

    // Evaluate badges asynchronously (non-blocking)
    if (userId) evaluateAndGrantBadges(userId).catch(() => {});

    res.status(201).json({
      success: true,
      id: result.insertId,
      chapter_id: chapterId,
      status: "pending_approval"
    });
  } catch (error) {
    next(error);
  }
}

export async function getComments(req, res, next) {
  const chapterId = parseInt(req.params.chapterId);
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  if (isNaN(chapterId)) return res.status(400).json({ error: "chapterId inválido" });

  try {
    const [rows] = await pool.query(
      `SELECT c.id, c.contenido, c.es_anonimo, c.fecha_creacion, c.parent_id,
              u.nombre_visible, u.id AS author_id, u.avatar_url,
              u.badge_equipada,
              (SELECT i2.nombre FROM insignias i2 WHERE i2.slug = u.badge_equipada LIMIT 1) as badge_nombre,
              (SELECT GROUP_CONCAT(i.slug SEPARATOR ',') 
               FROM usuario_insignias ui
               JOIN insignias i ON ui.insignia_id = i.id
               WHERE ui.usuario_id = c.usuario_id) as insignias
       FROM comentarios c
       LEFT JOIN usuarios u ON c.usuario_id = u.id
       WHERE c.capitulo_id = ? AND c.es_aprobado = 1
       ORDER BY c.fecha_creacion ASC LIMIT ? OFFSET ?`,
      [chapterId, limit, offset]
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM comentarios WHERE capitulo_id = ? AND es_aprobado = 1`,
      [chapterId]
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

export async function approveComment(req, res, next) {
  const commentId = parseInt(req.params.commentId);

  if (isNaN(commentId)) return res.status(400).json({ error: "commentId inválido" });

  try {
    const connection = await pool.getConnection();
    await connection.query(
      `UPDATE comentarios SET es_aprobado = 1 WHERE id = ?`,
      [commentId]
    );
    connection.release();

    await deleteByPatterns([`v1:chapters:*:comments:*`]);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}

export async function deleteComment(req, res, next) {
  const commentId = parseInt(req.params.commentId);

  if (isNaN(commentId)) return res.status(400).json({ error: "commentId inválido" });

  try {
    const connection = await pool.getConnection();
    await connection.query(
      `DELETE FROM comentarios WHERE id = ?`,
      [commentId]
    );
    connection.release();

    await deleteByPatterns([`v1:chapters:*:comments:*`]);

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
}
