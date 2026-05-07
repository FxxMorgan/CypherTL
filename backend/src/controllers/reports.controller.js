import { pool } from "../db/mysql.js";

export async function reportChapter(req, res, next) {
  const chapterId = parseInt(req.params.chapterId);
  const userId = req.user?.id || null;
  const issueType = String(req.body.issue_type || "").trim().slice(0, 50);
  const description = String(req.body.description || "").trim().slice(0, 1000);

  if (isNaN(chapterId)) return res.status(400).json({ error: "chapterId inválido" });
  if (!issueType) return res.status(400).json({ error: "issue_type es obligatorio" });

  const validTypes = ["broken_images", "pages_out_of_order", "wrong_chapter", "missing_pages", "video_not_loading", "audio_issues", "subtitles_missing", "formatting_issues", "other"];
  if (!validTypes.includes(issueType)) {
    return res.status(400).json({ error: "tipo de reporte inválido" });
  }

  try {
    await pool.query(
      `INSERT INTO reportes_capitulos (capitulo_id, usuario_id, tipo_issue, descripcion, creado_en)
       VALUES (?, ?, ?, ?, NOW())`,
      [chapterId, userId, issueType, description || null]
    );

    res.status(201).json({ success: true });
  } catch (error) {
    // Si la tabla no existe, responder OK sin guardar
    if (error.code === "ER_NO_SUCH_TABLE" || error.errno === 1146) {
      return res.status(201).json({ success: true, saved: false });
    }
    next(error);
  }
}
