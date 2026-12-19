import { Router } from "express";
import { checkDatabaseConnectivity } from "../config/prisma";

const healthRouter = Router();

healthRouter.get("/", async (_req, res, next) => {
  try {
    const database = await checkDatabaseConnectivity();
    const isError = database.status === "error";

    res.status(isError ? 503 : 200).json({
      success: !isError,
      data: {
        status: isError ? "degraded" : "ok",
        service: "kardashev-api",
        timestamp: new Date().toISOString(),
        database,
      },
    });
  } catch (error) {
    next(error);
  }
});

export { healthRouter };
