import { redis } from "../db/redis.js";
import { env } from "../config/env.js";

const CACHE_PREFIX = env.redisKeyPrefix || "cypher:";

function withPrefix(keyOrPattern) {
  return `${CACHE_PREFIX}${keyOrPattern}`;
}

export async function getOrSetCache(cacheKey, ttlSeconds, fetcher) {
  const redisKey = withPrefix(cacheKey);
  try {
    const cached = await redis.get(redisKey);
    if (cached) {
      return { data: JSON.parse(cached), source: "cache" };
    }
  } catch (error) {
    console.error("[cache] redis get failed:", error.message);
  }

  const data = await fetcher();

  try {
    if (data != null) {
      await redis.set(redisKey, JSON.stringify(data), "EX", ttlSeconds);
    }
  } catch (error) {
    console.error("[cache] redis set failed:", error.message);
  }

  return { data, source: "db" };
}

export async function getCache(cacheKey) {
  const redisKey = withPrefix(cacheKey);
  try {
    const cached = await redis.get(redisKey);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (error) {
    console.error("[cache] redis get failed:", error.message);
  }
  return null;
}

export async function setCache(cacheKey, ttlSeconds, data) {
  const redisKey = withPrefix(cacheKey);
  try {
    if (data != null) {
      await redis.set(redisKey, JSON.stringify(data), "EX", ttlSeconds);
    }
  } catch (error) {
    console.error("[cache] redis set failed:", error.message);
  }
}

export async function deleteByPatterns(patterns) {
  const uniquePatterns = [...new Set(patterns.filter(Boolean))];
  for (const rawPattern of uniquePatterns) {
    const pattern = withPrefix(rawPattern);
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 200);
        cursor = nextCursor;
        if (keys.length > 0) {
          await redis.del(keys);
        }
      } while (cursor !== "0");
    } catch (error) {
      console.error("[cache] redis delete failed:", error.message);
    }
  }
}
