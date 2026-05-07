import { Router } from "express";
import { listScans, getScanBySlug, createScan, updateScan, addScanMember, removeScanMember, getMyScan } from "../controllers/scans.controller.js";
import { submitScanSeries, getScanSeries, updateScanSeries } from "../controllers/scan-submissions.controller.js";
import { getScanSeriesChapters, getScanChapterById, createScanNovelChapter, createScanComicChapter, createScanAnimeEpisode, updateScanChapter, deleteScanChapter } from "../controllers/scan-chapters.controller.js";
import { requireUser } from "../middlewares/auth.js";

const router = Router();

// Public
router.get("/", listScans);
router.get("/my", requireUser, getMyScan);
router.get("/:slug", getScanBySlug);

// Authenticated
router.post("/", requireUser, createScan);
router.put("/:scanId", requireUser, updateScan);
router.post("/:scanId/members", requireUser, addScanMember);
router.delete("/:scanId/members/:memberId", requireUser, removeScanMember);

// Scan submissions
router.post("/:scanId/series", requireUser, submitScanSeries);
router.get("/:scanId/series", requireUser, getScanSeries);
router.put("/:scanId/series/:seriesId", requireUser, updateScanSeries);

// Scan chapter management (membership-verified, not admin-only)
router.get("/series/:seriesId/chapters", requireUser, getScanSeriesChapters);
router.get("/series/:seriesId/chapters/:chapterId", requireUser, getScanChapterById);
router.post("/series/:seriesId/chapters/novel", requireUser, createScanNovelChapter);
router.post("/series/:seriesId/chapters/comic", requireUser, createScanComicChapter);
router.post("/series/:seriesId/chapters/anime", requireUser, createScanAnimeEpisode);
router.put("/series/:seriesId/chapters/:chapterId", requireUser, updateScanChapter);
router.delete("/series/:seriesId/chapters/:chapterId", requireUser, deleteScanChapter);

export default router;
