import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma";
import { getSupabaseAdmin } from "../config/supabase";
import { AppError } from "./errorHandler";

export interface VerifiedTokenUser {
  id: string;
  email?: string;
}

export interface ProfileRecord {
  id: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

export interface AuthDependencies {
  verifyToken: (token: string) => Promise<VerifiedTokenUser | null>;
  findProfile: (userId: string) => Promise<ProfileRecord | null>;
}

const defaultAuthDependencies: AuthDependencies = {
  async verifyToken(token: string) {
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      throw new AppError(
        503,
        "AUTH_NOT_CONFIGURED",
        "Authentication service is not configured."
      );
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return null;
    }

    return {
      id: data.user.id,
      email: data.user.email,
    };
  },

  async findProfile(userId: string) {
    return prisma.profile.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });
  },
};

export function createAuthenticateMiddleware(
  deps: AuthDependencies = defaultAuthDependencies
) {
  return async function authenticate(
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError(
          401,
          "AUTH_REQUIRED",
          "Missing or malformed Authorization header."
        );
      }

      const token = authHeader.slice("Bearer ".length).trim();
      if (!token) {
        throw new AppError(
          401,
          "AUTH_REQUIRED",
          "Missing authentication token."
        );
      }

      const verifiedUser = await deps.verifyToken(token);
      if (!verifiedUser) {
        throw new AppError(
          401,
          "INVALID_TOKEN",
          "Invalid or expired authentication token."
        );
      }

      const profile = await deps.findProfile(verifiedUser.id);
      if (!profile) {
        throw new AppError(
          403,
          "PROFILE_NOT_FOUND",
          "Administrator profile is not provisioned."
        );
      }

      if (!profile.isActive) {
        throw new AppError(
          403,
          "ACCOUNT_INACTIVE",
          "Administrator account is inactive."
        );
      }

      req.auth = {
        userId: profile.id,
        email: verifiedUser.email,
        fullName: profile.fullName,
        role: profile.role,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}

export const authenticate = createAuthenticateMiddleware();
