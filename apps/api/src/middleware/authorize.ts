import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errorHandler";

export function authorize(...allowedRoles: UserRole[]) {
  return function authorizeMiddleware(
    req: Request,
    _res: Response,
    next: NextFunction
  ): void {
    if (!req.auth) {
      next(
        new AppError(
          401,
          "AUTH_REQUIRED",
          "Authentication is required for this resource."
        )
      );
      return;
    }

    if (!allowedRoles.includes(req.auth.role)) {
      next(
        new AppError(
          403,
          "FORBIDDEN",
          "You do not have permission to perform this action."
        )
      );
      return;
    }

    next();
  };
}
