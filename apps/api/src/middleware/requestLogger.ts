import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export function resolveRequestId(headerValue: string | string[] | undefined): string {
  const candidate = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (candidate && SAFE_REQUEST_ID_PATTERN.test(candidate.trim())) {
    return candidate.trim();
  }
  return crypto.randomUUID();
}

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const requestId = resolveRequestId(req.headers["x-request-id"]);
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  if (env.NODE_ENV === "test") {
    next();
    return;
  }

  const start = Date.now();
  const requestPath = req.path;
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    // Emit structured JSON logs without query strings, bodies, or auth headers
    console.log(
      JSON.stringify({
        level: "info",
        timestamp: new Date().toISOString(),
        service: "kardashev-api",
        requestId,
        method: req.method,
        path: requestPath,
        statusCode: res.statusCode,
        durationMs,
      })
    );
  });

  next();
}
