import { Router } from "express";
import { getProfile, updateProfile, toggleLike, addProfileComment, uploadAvatar, equipBadge, updateTheme } from "../controllers/profiles.controller.js";
import { requireUser, optionalUser } from "../middlewares/auth.js";
import { writeLimiter, apiLimiter } from "../middlewares/rate-limit.js";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-avatar-${req.user.id}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } });

export const profilesRouter = Router();

// Públicas pero cambian comportamiento si estas logeado (para saber si diste like)
profilesRouter.get("/:userId", optionalUser, apiLimiter, getProfile);

// Privadas
profilesRouter.post("/settings", requireUser, writeLimiter, updateProfile);
profilesRouter.post("/avatar", requireUser, writeLimiter, upload.single("avatar"), uploadAvatar);
profilesRouter.put("/badge", requireUser, writeLimiter, equipBadge);
profilesRouter.put("/theme", requireUser, writeLimiter, updateTheme);
profilesRouter.post("/:userId/like", requireUser, writeLimiter, toggleLike);
profilesRouter.post("/:userId/comments", requireUser, writeLimiter, addProfileComment);
