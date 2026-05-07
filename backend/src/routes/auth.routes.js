import { Router } from "express";
import { loginAdmin, getAdminSession, registerUser, loginUser, getUserSession } from "../controllers/auth.controller.js";
import { requireAdmin, requireUser } from "../middlewares/auth.js";

const router = Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", requireUser, getUserSession);

router.post("/admin/login", loginAdmin);
router.get("/admin/me", requireAdmin(), getAdminSession);

export default router;