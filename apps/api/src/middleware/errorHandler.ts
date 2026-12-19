import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  void _next;

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (err instanceof Error && err.message.startsWith("Origin not allowed")) {
    res.status(403).json({
      success: false,
      error: {
        code: "CORS_FORBIDDEN",
        message: "Origin not allowed by CORS policy.",
      },
    });
    return;
  }

  console.error("Unhandled API error:", err);

  const message =
    env.NODE_ENV === "production" || !(err instanceof Error)
      ? "An unexpected internal error occurred."
      : err.message;

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message,
    },
  });
}
