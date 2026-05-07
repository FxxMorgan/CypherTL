import { redis } from "../db/redis.js";

function getIp(req) {
  return req.ip || req.connection?.remoteAddress || "unknown";
}

function getUserId(req) {
  return req.user?.id || null;
}

/**
 * Redis-backed rate limiter middleware.
 * @param {object} opts
 * @param {number} opts.windowSec  - Window in seconds (default 60)
 * @param {number} opts.max        - Max requests per window (default 60)
 * @param {number} opts.authMax    - Max for authenticated users (default max * 2)
 * @param {string} opts.prefix     - Redis key prefix (default "rl:")
 * @param {function} opts.keyFn    - Custom key function (req) => string
 */
export function rateLimit({ windowSec = 60, max = 60, authMax, prefix = "rl:", keyFn } = {}) {
  return async (req, res, next) => {
    try {
      const ip = getIp(req);
      const userId = getUserId(req);
      const effectiveMax = userId && authMax ? authMax : max;
      const key = prefix + (keyFn ? keyFn(req) : userId ? `user:${userId}` : `ip:${ip}`);

      const current = await redis.incr(key);
      if (current === 1) {
        await redis.expire(key, windowSec);
      }

      res.set("X-RateLimit-Limit", String(effectiveMax));
      res.set("X-RateLimit-Remaining", String(Math.max(0, effectiveMax - current)));

      if (current > effectiveMax) {
        const retryAfter = Math.ceil(
          (await redis.ttl(key)) || windowSec
        );
        res.set("Retry-After", String(retryAfter));
        return res.status(429).json({
          error: "Demasiadas solicitudes. Intenta de nuevo más tarde.",
          retry_after: retryAfter,
        });
      }

      next();
    } catch {
      next();
    }
  };
}

export const authLimiter = rateLimit({ windowSec: 300, max: 60, authMax: 120, prefix: "rl:auth:" });
export const apiLimiter = rateLimit({ windowSec: 60, max: 30, authMax: 300, prefix: "rl:api:" });
export const writeLimiter = rateLimit({ windowSec: 60, max: 10, authMax: 30, prefix: "rl:write:" });
export const heavyLimiter = rateLimit({ windowSec: 60, max: 6, authMax: 20, prefix: "rl:heavy:" });
