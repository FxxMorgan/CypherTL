import cors from "cors";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import adminRoutes from "./routes/admin.routes.js";
import { env } from "./config/env.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.js";
import { authLimiter, apiLimiter, writeLimiter } from "./middlewares/rate-limit.js";
import { getSitemap } from "./controllers/seo.controller.js";
import chaptersRoutes from "./routes/chapters.routes.js";
import mangasRoutes from "./routes/mangas.routes.js";
import authRoutes from "./routes/auth.routes.js";
import socialRoutes from "./routes/social.routes.js";
import { profilesRouter } from "./routes/profiles.routes.js";
import scansRoutes from "./routes/scans.routes.js";
import { redis } from "./db/redis.js";
import { pool } from "./db/mysql.js";

const app = express();

// Behind cPanel/Passenger (and most proxies), trust proxy so req.ip and secure cookies behave correctly.
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.allowedOrigins.length === 0) {
        return callback(null, true);
      }

      if (env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origen no permitido por CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

app.use(express.json({ limit: "25mb" }));

app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

// Structured request logging (lightweight)
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (duration > 2000 || res.statusCode >= 500) {
      console.log(JSON.stringify({
        level: res.statusCode >= 500 ? "error" : "warn",
        method: req.method,
        path: req.path,
        status: res.statusCode,
        duration_ms: duration,
        ip: req.ip,
        ts: new Date().toISOString(),
      }));
    }
  });
  next();
});

// Health check — verifies DB + Redis connectivity
app.get("/health", async (req, res) => {
  const checks = { api: true, db: false, redis: false };
  try {
    await pool.query("SELECT 1");
    checks.db = true;
  } catch { /* noop */ }
  try {
    await redis.ping();
    checks.redis = true;
  } catch { /* noop */ }

  const allOk = checks.api && checks.db && checks.redis;
  res.status(allOk ? 200 : 503).json({
    ok: allOk,
    service: "cypher-backend",
    checks,
    timestamp: new Date().toISOString(),
  });
});

// SEO — Sitemap XML accesible desde /v1/sitemap.xml o /sitemap.xml
app.get("/v1/sitemap.xml", getSitemap);
app.get("/sitemap.xml", getSitemap);

// Rate limiting per route group
app.use("/api/v1/auth", authLimiter);

// Public routes
app.use("/api/v1/mangas", apiLimiter, mangasRoutes);
app.use("/api/v1/chapters", apiLimiter, chaptersRoutes);
app.use("/api/v1/scans", apiLimiter, scansRoutes);

// Protected routes (write operations with stricter limits)
app.use("/api/v1/admin", writeLimiter, adminRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/profiles", profilesRouter);
app.use("/api/v1", socialRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
