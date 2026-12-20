import cors from "cors";
import express from "express";
import { corsOptions } from "./config/cors";
import { errorHandler } from "./middleware/errorHandler";
import { notFoundHandler } from "./middleware/notFoundHandler";
import { requestLogger } from "./middleware/requestLogger";
import { authRouter } from "./routes/auth.routes";
import { articleRouter } from "./routes/article.routes";
import { categoryRouter } from "./routes/category.routes";
import { healthRouter } from "./routes/health.routes";
import { resourceRouter } from "./routes/resource.routes";

export function createApp() {
  const app = express();

  app.use(cors(corsOptions));
  app.use(express.json());
  app.use(requestLogger);

  app.use("/api/v1/health", healthRouter);
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/categories", categoryRouter);
  app.use("/api/v1/articles", articleRouter);
  app.use("/api/v1/resources", resourceRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
