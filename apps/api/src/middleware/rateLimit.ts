/**
 * Rate-limit middleware configuration.
 *
 * - Uses express-rate-limit's default in-memory MemoryStore, which assumes a
 *   single Render API instance; introduce a shared store (e.g. Redis) before
 *   scaling horizontally across multiple instances.
 * - IP-keyed limiters rely on Express `trust proxy = 3` (Cloudflare edge +
 *   2 Render load-balancer hops) in `app.ts` so `req.ip` resolves to the
 *   original client IP without trusting spoofed leftmost hops.
 */
import type { Request, Response } from "express";
import {
  ipKeyGenerator,
  rateLimit,
  type RateLimitRequestHandler,
} from "express-rate-limit";

/**
 * NOTE: Uses express-rate-limit's default in-memory store, which is scoped
 * per Node.js process instance and resets on restart/redeploy. If Kardashev API
 * is scaled horizontally across multiple Render instances in the future,
 * configure a shared external store (such as Redis) for distributed limits.
 */

function resolveIpKey(req: Request): string {
  const ip = req.ip || req.socket.remoteAddress || "unknown";
  return ipKeyGenerator(ip);
}

function resolveAdminUserKey(req: Request): string {
  // Always derive from verified req.auth.userId (never trust req.body user IDs).
  if (req.auth?.userId) {
    return `user:${req.auth.userId}`;
  }
  return `ip:${resolveIpKey(req)}`;
}

function buildRateLimitHandler(message: string) {
  return (_req: Request, res: Response) => {
    res.status(429).json({
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message,
      },
    });
  };
}

export interface RateLimiters {
  publicApiLimiter: RateLimitRequestHandler;
  quizAttemptLimiter: RateLimitRequestHandler;
  authMeLimiter: RateLimitRequestHandler;
  pdfUploadLimiter: RateLimitRequestHandler;
  adminWriteLimiter: RateLimitRequestHandler;
  youtubeSyncLimiter: RateLimitRequestHandler;
  enquirySubmitLimiter: RateLimitRequestHandler;
}

export function createRateLimiters(overrides?: {
  publicMax?: number;
  quizAttemptMax?: number;
  authMeMax?: number;
  pdfUploadMax?: number;
  adminWriteMax?: number;
  youtubeSyncMax?: number;
  enquirySubmitMax?: number;
}): RateLimiters {
  const publicApiLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    limit: overrides?.publicMax ?? 120,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveIpKey,
    skip: (req) =>
      req.path === "/health" || req.path.startsWith("/health/"),
    handler: buildRateLimitHandler(
      "Too many requests. Please wait a minute before trying again."
    ),
  });

  const quizAttemptLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    limit: overrides?.quizAttemptMax ?? 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveIpKey,
    handler: buildRateLimitHandler(
      "Too many quiz attempt or answer-check requests. Please slow down."
    ),
  });

  const authMeLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    limit: overrides?.authMeMax ?? 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveIpKey,
    handler: buildRateLimitHandler(
      "Too many authentication verification requests. Please try again shortly."
    ),
  });

  const pdfUploadLimiter = rateLimit({
    windowMs: 15 * 60_000, // 15 minutes
    limit: overrides?.pdfUploadMax ?? 10,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveIpKey,
    handler: buildRateLimitHandler(
      "PDF upload limit reached (10 uploads per 15 minutes). Please try again later."
    ),
  });

  const adminWriteLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    limit: overrides?.adminWriteMax ?? 60,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveAdminUserKey,
    handler: buildRateLimitHandler(
      "Too many administrative write requests. Please wait a moment before retrying."
    ),
  });

  const youtubeSyncLimiter = rateLimit({
    windowMs: 60 * 60_000, // 1 hour
    limit: overrides?.youtubeSyncMax ?? 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveAdminUserKey,
    handler: buildRateLimitHandler(
      "YouTube channel sync limit reached (5 syncs per hour). Please try again later."
    ),
  });

  const enquirySubmitLimiter = rateLimit({
    windowMs: 15 * 60_000, // 15 minutes
    limit: overrides?.enquirySubmitMax ?? 5,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: resolveIpKey,
    handler: buildRateLimitHandler(
      "Too many enquiry submissions. Please wait 15 minutes before trying again."
    ),
  });

  return {
    publicApiLimiter,
    quizAttemptLimiter,
    authMeLimiter,
    pdfUploadLimiter,
    adminWriteLimiter,
    youtubeSyncLimiter,
    enquirySubmitLimiter,
  };
}

const defaultLimiters = createRateLimiters();

export const {
  publicApiLimiter,
  quizAttemptLimiter,
  authMeLimiter,
  pdfUploadLimiter,
  adminWriteLimiter,
  youtubeSyncLimiter,
  enquirySubmitLimiter,
} = defaultLimiters;
