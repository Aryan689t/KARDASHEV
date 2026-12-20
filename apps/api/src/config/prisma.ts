import { PrismaClient } from "@prisma/client";
import { env } from "./env";
import { scrubSensitiveString } from "./sentry";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export type DatabaseStatus =
  | { status: "connected" }
  | { status: "not_configured"; message: string }
  | { status: "error"; message: string };

export async function checkDatabaseConnectivity(): Promise<DatabaseStatus> {
  if (!env.DATABASE_URL) {
    return {
      status: "not_configured",
      message: "DATABASE_URL is not configured.",
    };
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "connected" };
  } catch (error) {
    const message =
      error instanceof Error
        ? scrubSensitiveString(error.message)
        : "Database connection failed.";
    return {
      status: "error",
      message:
        env.NODE_ENV === "production"
          ? "Database connection failed."
          : message,
    };
  }
}
