import { Router } from "express";
import { createNovelChapterFromDashboard, updateNovelChapterFromDashboard } from "../controllers/admin-novels.controller.js";
import { bulkUploadTxtChapters } from "../controllers/admin-bulk-upload.controller.js";
import { createComicChapterFromDashboard, updateComicChapterFromDashboard } from "../controllers/admin-comics.controller.js";
import { createAnimeEpisodeFromDashboard, updateAnimeEpisodeFromDashboard, getAnimeEpisodes } from "../controllers/admin-anime.controller.js";
import { getAdminSeries, createAdminSeries, getAdminSeriesById, updateAdminSeries, deleteAdminSeries } from "../controllers/admin-series.controller.js";
import { getAdminChapters, getAdminChapterById, deleteAdminChapter } from "../controllers/admin-chapters.controller.js";
import { getAdminUsers, getAdminUserById, createAdminUser, updateAdminUser, deleteAdminUser } from "../controllers/admin-users.controller.js";
import { getAnalytics } from "../controllers/admin-analytics.controller.js";
import { requireApiToken, requireAdmin } from "../middlewares/auth.js";
import multer from "multer";

const txtUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 100 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "text/plain" || file.originalname.endsWith(".txt")) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten archivos .txt"), false);
    }
  },
});

const router = Router();

router.get("/analytics", requireAdmin(["superadmin", "admin"]), getAnalytics);

// Test route to verify server has updated code
router.get("/ping-update", (req, res) => res.json({ status: "updated", version: 2 }));

router.post("/novels/:novelId/chapters", requireAdmin(["superadmin", "admin", "editor"]), createNovelChapterFromDashboard);
router.put("/novels/:novelId/chapters/:chapterId", requireAdmin(["superadmin", "admin", "editor"]), updateNovelChapterFromDashboard);
router.post("/novels/:novelId/chapters/bulk-txt", requireAdmin(["superadmin", "admin", "editor"]), txtUpload.array("files", 100), bulkUploadTxtChapters);
router.post("/comics/:comicId/chapters", requireAdmin(["superadmin", "admin", "editor"]), createComicChapterFromDashboard);
router.put("/comics/:comicId/chapters/:chapterId", requireAdmin(["superadmin", "admin", "editor"]), updateComicChapterFromDashboard);
router.get("/anime/:animeId/episodes", requireAdmin(), getAnimeEpisodes);
router.post("/anime/:animeId/episodes", requireAdmin(["superadmin", "admin", "editor"]), createAnimeEpisodeFromDashboard);
router.put("/anime/:animeId/episodes/:chapterId", requireAdmin(["superadmin", "admin", "editor"]), updateAnimeEpisodeFromDashboard);
router.get("/series/:seriesId/chapters", requireAdmin(), getAdminChapters);
router.get("/series/:seriesId/chapters/:chapterId", requireAdmin(), getAdminChapterById);
router.delete("/series/:seriesId/chapters/:chapterId", requireAdmin(["superadmin", "admin", "editor"]), deleteAdminChapter);

router.get("/series", requireAdmin(), getAdminSeries);
router.get("/series/:seriesId", requireAdmin(), getAdminSeriesById);
router.post("/series", requireAdmin(["superadmin", "admin", "editor"]), createAdminSeries);
router.put("/series/:seriesId", requireAdmin(["superadmin", "admin", "editor"]), updateAdminSeries);
router.delete("/series/:seriesId", requireAdmin(["superadmin", "admin", "editor"]), deleteAdminSeries);

router.get("/users", requireAdmin(["superadmin"]), getAdminUsers);
router.get("/users/:userId", requireAdmin(["superadmin"]), getAdminUserById);
router.post("/users", requireAdmin(["superadmin"]), createAdminUser);
router.put("/users/:userId", requireAdmin(["superadmin"]), updateAdminUser);
router.delete("/users/:userId", requireAdmin(["superadmin"]), deleteAdminUser);

// ─── Moderation: Scan-submitted content ───
router.get("/pending", requireAdmin(), async (req, res, next) => {
  try {
    const { pool } = await import("../db/mysql.js");
    const [rows] = await pool.query(
      `SELECT s.id, s.slug, s.titulo, s.tipo, s.portada_url, s.sinopsis, s.created_at,
              sc.nombre AS scan_nombre, sc.slug AS scan_slug, sc.logo_url AS scan_logo
       FROM series s
       LEFT JOIN scans sc ON sc.id = s.scan_id
       WHERE s.aprobada = 0
       ORDER BY s.created_at DESC`
    );
    return res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

router.put("/series/:seriesId/approve", requireAdmin(["superadmin", "admin"]), async (req, res, next) => {
  try {
    const { pool } = await import("../db/mysql.js");
    const { deleteByPatterns } = await import("../utils/cache.js");
    const id = parseInt(req.params.seriesId);
    await pool.query("UPDATE series SET aprobada = 1, es_publica = 1 WHERE id = ?", [id]);
    await deleteByPatterns(["v1:mangas:list:*", `v1:mangas:${id}`]);
    return res.json({ success: true, message: "Serie aprobada y publicada" });
  } catch (err) { next(err); }
});

router.put("/series/:seriesId/reject", requireAdmin(["superadmin", "admin"]), async (req, res, next) => {
  try {
    const { pool } = await import("../db/mysql.js");
    const id = parseInt(req.params.seriesId);
    await pool.query("DELETE FROM series WHERE id = ? AND aprobada = 0", [id]);
    return res.json({ success: true, message: "Serie rechazada y eliminada" });
  } catch (err) { next(err); }
});

router.put("/scans/:scanId/verify", requireAdmin(["superadmin"]), async (req, res, next) => {
  try {
    const { pool } = await import("../db/mysql.js");
    const id = parseInt(req.params.scanId);
    const verified = req.body.verified ? 1 : 0;
    await pool.query("UPDATE scans SET es_verificado = ? WHERE id = ?", [verified, id]);
    return res.json({ success: true, message: verified ? "Scan verificado" : "Verificación removida" });
  } catch (err) { next(err); }
});

export default router;
