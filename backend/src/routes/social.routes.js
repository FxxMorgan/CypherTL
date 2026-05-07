import { Router } from "express";
import { addComment, getComments } from "../controllers/comments.controller.js";
import { addBookmark, removeBookmark, getUserBookmarks, getBookmarkStatus } from "../controllers/bookmarks.controller.js";
import { updateReadingProgress, getReadingProgress, getUserReadingHistory, markSeriesAsRead } from "../controllers/reading-progress.controller.js";
import { reportChapter } from "../controllers/reports.controller.js";
import { requireUser, optionalUser } from "../middlewares/auth.js";

const router = Router();

router.get("/chapters/:chapterId/comments", getComments);
router.post("/chapters/:chapterId/comments", requireUser, addComment);

router.get("/series/:seriesId/bookmark", optionalUser, getBookmarkStatus);
router.post("/series/:seriesId/bookmark", requireUser, addBookmark);
router.delete("/series/:seriesId/bookmark", requireUser, removeBookmark);

router.get("/users/me/bookmarks", requireUser, getUserBookmarks);

router.put("/chapters/:chapterId/progress", requireUser, updateReadingProgress);
router.get("/chapters/:chapterId/progress", requireUser, getReadingProgress);
router.get("/users/me/progress", requireUser, getUserReadingHistory);
router.put("/series/:seriesId/mark-read", requireUser, markSeriesAsRead);

// Reports
router.post("/chapters/:chapterId/report", optionalUser, reportChapter);

export default router;
