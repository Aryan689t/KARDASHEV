import { Router, type Request, type Response, type NextFunction } from "express";
import { checkDatabaseConnectivity } from "../config/prisma";

const healthRouter = Router();

async function handleReadinessCheck(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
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
}

healthRouter.get("/", handleReadinessCheck);
healthRouter.get("/ready", handleReadinessCheck);

healthRouter.get("/live", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "kardashev-api",
      timestamp: new Date().toISOString(),
    },
  });
});

export { healthRouter };
