import { createApp } from "./app";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import { initBackendSentry } from "./config/sentry";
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

const shutdown = createGracefulShutdown({
  server,
  disconnect: () => prisma.$disconnect(),
});

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
