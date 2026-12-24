import cors from "cors";
import express from "express";
import helmet from "helmet";
import { corsOptions } from "./config/cors";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import {
  publicApiLimiter,
  type RateLimiters,
} from "./middleware/rateLimit";
import { requestLogger } from "./middleware/requestLogger";
import { authRouter } from "./routes/auth.routes";
import { articleRouter } from "./routes/article.routes";
import { backupRouter } from "./routes/backup.routes";
import { categoryRouter } from "./routes/category.routes";
import { enquiryRouter } from "./routes/enquiry.routes";
import { healthRouter } from "./routes/health.routes";
import { questionRouter } from "./routes/question.routes";
import { quizRouter } from "./routes/quiz.routes";
import { resourceRouter } from "./routes/resource.routes";
import { createStagingSentryCheckRouter } from "./routes/stagingSentryCheck.routes";
import { updateRouter } from "./routes/update.routes";
import { videoRouter } from "./routes/video.routes";

export function createApp(limiters?: Partial<RateLimiters>) {
  const app = express();

  // Trust 3 reverse-proxy hops (Cloudflare edge + 2 Render load-balancer hops)
  // so req.ip resolves to the original client IP without trusting spoofed leftmost hops.
  app.set("trust proxy", 3);
  app.disable("x-powered-by");
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    })
  );
  app.use(cors(corsOptions));
  app.use(express.json());
  app.use(requestLogger);

  app.use("/api/v1", limiters?.publicApiLimiter ?? publicApiLimiter);
  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/backups", backupRouter);
  app.use("/api/v1/categories", categoryRouter);
  app.use("/api/v1/enquiries", enquiryRouter);
  app.use("/api/v1/articles", articleRouter);
  app.use("/api/v1/questions", questionRouter);
  app.use("/api/v1/quizzes", quizRouter);
  app.use("/api/v1/resources", resourceRouter);
  app.use("/api/v1/updates", updateRouter);
  app.use("/api/v1/videos", videoRouter);

  if (env.SENTRY_ENVIRONMENT === "staging") {
    app.use("/api/v1/internal", createStagingSentryCheckRouter());
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
