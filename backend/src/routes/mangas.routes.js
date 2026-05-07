import { Router } from "express";
import {
  createManga,
  getMangaById,
  listMangaChapters,
  listMangas,
} from "../controllers/mangas.controller.js";
import { requireApiToken, optionalUser } from "../middlewares/auth.js";

const router = Router();

router.get("/", listMangas);
router.get("/:id", optionalUser, getMangaById);
router.get("/:id/chapters", optionalUser, listMangaChapters);
router.post("/", requireApiToken, createManga);

export default router;
