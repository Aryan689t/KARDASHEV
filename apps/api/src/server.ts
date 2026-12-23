import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { initBackendSentry, scrubSensitiveString } from "./config/sentry";
import { createGracefulShutdown } from "./utils/gracefulShutdown";

const sentryEnabled = initBackendSentry();
const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(
    JSON.stringify({
      level: "info",
      timestamp: new Date().toISOString(),
      service: "kardashev-api",
      message: "API server listening",
      port: env.PORT,
      environment: env.NODE_ENV,
      sentryEnabled,
    })
  );
});

const warmupPromise = env.DATABASE_URL
  ? prisma.$connect().catch((error: unknown) => {
      const message =
        error instanceof Error
          ? scrubSensitiveString(error.message)
          : "Unknown warmup error";
      console.warn(
        JSON.stringify({
          level: "warn",
          timestamp: new Date().toISOString(),
          service: "kardashev-api",
          message: "Prisma startup warmup failed",
          error: message,
        })
      );
    })
  : Promise.resolve();

const shutdown = createGracefulShutdown({
  server,
  disconnect: async () => {
    await warmupPromise;
    await prisma.$disconnect();
  },
});

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
