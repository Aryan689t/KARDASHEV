import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import {
  ipKeyGenerator,
  rateLimit,
  type RateLimitRequestHandler,
} from "express-rate-limit";

const PROCESS_INSTANCE_ID = crypto.randomUUID();
let warnedMissingDiagnosticSecret = false;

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

function hashIpKey(ipKey: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(ipKey)
    .digest("hex")
    .slice(0, 16);
}

function hashOptionalIp(
  value: string | undefined,
  secret: string
): string | null {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === "undefined" || trimmed === "unknown") {
    return null;
  }
  return hashIpKey(trimmed, secret);
}

function getSingleHeader(
  value: string | string[] | undefined
): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && value.length > 0) {
    return value[0];
  }
  return undefined;
}

function hashForwardedFor(
  value: string | string[] | undefined,
  secret: string
): string[] {
  const raw = Array.isArray(value) ? value.join(",") : value;
  if (!raw) {
    return [];
  }
  return raw
    .split(",")
    .map((entry) => hashOptionalIp(entry, secret))
    .filter((hashed): hashed is string => hashed !== null);
}

function isHealthPath(reqPath: string): boolean {
  return reqPath === "/health" || reqPath.startsWith("/health/");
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
    skip: (req) => isHealthPath(req.path),
    handler: buildRateLimitHandler(
      "Too many requests. Please wait a minute before trying again."
    ),
  });

  const wrappedPublicApiLimiter: RateLimitRequestHandler = Object.assign(
    (req: Request, res: Response, next: NextFunction) => {
      if (
        process.env.ENABLE_RATE_LIMIT_DIAGNOSTIC === "true" &&
        process.env.RATE_LIMIT_DIAGNOSTIC_ENV === "staging" &&
        process.env.NODE_ENV !== "test" &&
        !isHealthPath(req.path)
      ) {
        const diagnosticSecret =
          process.env.RATE_LIMIT_DIAGNOSTIC_SECRET?.trim();
        if (!diagnosticSecret) {
          if (!warnedMissingDiagnosticSecret) {
            warnedMissingDiagnosticSecret = true;
            console.warn(
              JSON.stringify({
                level: "warn",
                timestamp: new Date().toISOString(),
                service: "kardashev-api",
                event: "rate_limit_diagnostic_disabled",
                processId: PROCESS_INSTANCE_ID,
                message:
                  "RATE_LIMIT_DIAGNOSTIC_SECRET is missing; disabling rate-limit diagnostic logging.",
              })
            );
          }
        } else {
          const hasIp = Boolean(req.ip || req.socket.remoteAddress);
          const rateLimitKeyHash = hasIp
            ? hashIpKey(resolveIpKey(req), diagnosticSecret)
            : null;
          const reqIpHash = hashOptionalIp(req.ip, diagnosticSecret);
          const remoteAddressHash = hashOptionalIp(
            req.socket.remoteAddress,
            diagnosticSecret
          );
          const xForwardedForHashes = hashForwardedFor(
            req.headers["x-forwarded-for"],
            diagnosticSecret
          );
          const cfConnectingIpHash = hashOptionalIp(
            getSingleHeader(req.headers["cf-connecting-ip"]),
            diagnosticSecret
          );
          const xRealIpHash = hashOptionalIp(
            getSingleHeader(req.headers["x-real-ip"]),
            diagnosticSecret
          );
          const trustProxy = req.app.get("trust proxy") as unknown;
          const renderInstanceId = process.env.RENDER_INSTANCE_ID
            ? process.env.RENDER_INSTANCE_ID.slice(0, 12)
            : undefined;

          res.on("finish", () => {
            console.log(
              JSON.stringify({
                level: "info",
                timestamp: new Date().toISOString(),
                service: "kardashev-api",
                event: "rate_limit_diagnostic",
                processId: PROCESS_INSTANCE_ID,
                ...(renderInstanceId ? { renderInstanceId } : {}),
                trustProxy,
                rateLimitKeyHash,
                reqIpHash,
                remoteAddressHash,
                xForwardedForHashes,
                cfConnectingIpHash,
                xRealIpHash,
                rateLimitRemaining:
                  res.getHeader("ratelimit-remaining") ?? null,
                statusCode: res.statusCode,
              })
            );
          });
        }
      }

      return publicApiLimiter(req, res, next);
    },
    publicApiLimiter
  );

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
    publicApiLimiter: wrappedPublicApiLimiter,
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
