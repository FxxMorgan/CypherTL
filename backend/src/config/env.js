import dotenv from "dotenv";

dotenv.config();

function toInt(value, fallback) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((item) => item.trim())
  .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: toInt(process.env.PORT, 3001),
  apiToken: process.env.API_TOKEN || "",
  jwtSecret: process.env.JWT_SECRET || "SUPER_SECRET_DEV_KEY_CHANGE_ME",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "8h",
  allowedOrigins,

  dbHost: process.env.DB_HOST || "127.0.0.1",
  dbPort: toInt(process.env.DB_PORT, 3306),
  dbUser: process.env.DB_USER || "root",
  dbPassword: process.env.DB_PASSWORD || "",
  dbName: process.env.DB_NAME || "cypher_db",
  dbConnectionLimit: toInt(process.env.DB_CONNECTION_LIMIT, 8),

  // Redis
  // Prefer REDIS_URL/REDIS_SOCKET_PATH when provided (common in managed/cPanel setups)
  redisUrl: process.env.REDIS_URL || "",
  redisSocketPath: process.env.REDIS_SOCKET_PATH || "",
  redisHost: process.env.REDIS_HOST || "127.0.0.1",
  redisPort: toInt(process.env.REDIS_PORT, 6379),
  redisPassword: process.env.REDIS_PASSWORD || "",
  redisDb: toInt(process.env.REDIS_DB, 0),
  redisKeyPrefix: process.env.REDIS_KEY_PREFIX || "cypher:",
};
