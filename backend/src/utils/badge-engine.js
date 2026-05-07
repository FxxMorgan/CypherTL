import { pool } from "../db/mysql.js";

/**
 * Evaluates all badge conditions for a user and grants any earned badges.
 * Called after key actions: commenting, bookmarking, reading chapters.
 * Uses INSERT IGNORE so it's safe to call multiple times.
 */
export async function evaluateAndGrantBadges(userId) {
  if (!userId) return;

  try {
    // 1. Get all badge definitions
    const [badges] = await pool.query("SELECT id, slug, condicion_tipo, condicion_valor FROM insignias");
    if (!badges.length) return;

    // 2. Get user stats in a single multi-query
    const [[commentCount]] = await pool.query(
      "SELECT COUNT(*) as cnt FROM comentarios WHERE usuario_id = ?", [userId]
    );
    const [[bookmarkCount]] = await pool.query(
      "SELECT COUNT(*) as cnt FROM favoritos WHERE usuario_id = ?", [userId]
    );
    const [[chapterReadCount]] = await pool.query(
      "SELECT COUNT(*) as cnt FROM progreso_lectura WHERE usuario_id = ?", [userId]
    );

    const stats = {
      COMENTARIOS_REALIZADOS: commentCount?.cnt || 0,
      OBRAS_BIBLIOTECA: bookmarkCount?.cnt || 0,
      CAPITULOS_LEIDOS: chapterReadCount?.cnt || 0,
    };

    // 3. Check each badge condition and grant if met
    for (const badge of badges) {
      const current = stats[badge.condicion_tipo];
      if (current !== undefined && current >= badge.condicion_valor) {
        // INSERT IGNORE prevents duplicate key errors
        await pool.query(
          "INSERT IGNORE INTO usuario_insignias (usuario_id, insignia_id) VALUES (?, ?)",
          [userId, badge.id]
        );
      }
    }
  } catch (err) {
    // Non-critical: log but don't crash the request
    console.error("[badge-engine] Error evaluating badges for user", userId, err.message);
  }
}
