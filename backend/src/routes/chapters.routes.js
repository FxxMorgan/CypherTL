import { Router } from "express";
import { createChapter, getChapterById, getChapterByMangaAndNumero } from "../controllers/chapters.controller.js";
import { requireApiToken } from "../middlewares/auth.js";

const router = Router();

router.get("/by-series/:serieId/:numero", getChapterByMangaAndNumero);
router.get("/:id", getChapterById);
router.post("/", requireApiToken, createChapter);

export default router;
