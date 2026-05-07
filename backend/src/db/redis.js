import Redis from "ioredis";
import { env } from "../config/env.js";

function buildRedisClient() {
  // 1) URL (Upstash/managed providers/cPanel sometimes exposes this)
  if (env.redisUrl) {
    return new Redis(env.redisUrl, {
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      keepAlive: 10000,
    });
  }

  // 2) Unix socket (some shared hostings expose Redis via socket path)
  if (env.redisSocketPath) {
    return new Redis({
      path: env.redisSocketPath,
      password: env.redisPassword || undefined,
      db: env.redisDb,
      lazyConnect: true,
      connectTimeout: 2000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      keepAlive: 10000,
    });
  }

  // 3) Host/port (local Docker/VM)
  return new Redis({
    host: env.redisHost,
    port: env.redisPort,
    password: env.redisPassword || undefined,
    db: env.redisDb,
    lazyConnect: true,
    connectTimeout: 2000,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    keepAlive: 10000,
  });
}

export const redis = buildRedisClient();

redis.on("error", (error) => {
  console.error("[redis] error:", error.message);
});

export async function connectRedis() {
  if (redis.status === "wait") {
    await redis.connect();
  }
}

export async function closeRedis() {
  if (redis.status === "ready") {
    await redis.quit();
  }
}
