import type { UserRole } from "@prisma/client";

export interface AuthenticatedAdmin {
  userId: string;
  email?: string;
  fullName: string;
  role: UserRole;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedAdmin;
      requestId?: string;
    }
  }
}
