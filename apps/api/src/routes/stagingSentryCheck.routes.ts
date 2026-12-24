import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import { env } from "../config/env";
import {
  captureBackendException,
  flushBackendSentry,
} from "../config/sentry";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { adminWriteLimiter } from "../middleware/rateLimit";

export interface StagingSentryCheckDeps {
  authMiddleware?: RequestHandler;
  captureFn?: typeof captureBackendException;
  flushFn?: typeof flushBackendSentry;
}

export function createStagingSentryCheckRouter(
  deps: StagingSentryCheckDeps = {}
) {
  const router = Router();
  const authMiddleware = deps.authMiddleware ?? authenticate;
  const captureFn = deps.captureFn ?? captureBackendException;
  const flushFn = deps.flushFn ?? flushBackendSentry;

  router.post(
    "/staging-sentry-check",
    authMiddleware,
    authorize("technical_admin"),
    adminWriteLimiter,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        if (env.SENTRY_ENVIRONMENT !== "staging") {
          res.status(404).json({
            success: false,
            error: {
              code: "NOT_FOUND",
              message: "Route not found.",
            },
          });
          return;
        }

        const verificationError = new Error(
          "KARDASHEV_STAGING_BACKEND_SENTRY_VERIFICATION"
        );
        const eventId = captureFn(verificationError, {
          requestId: req.requestId,
          method: req.method,
          path: req.path,
          statusCode: 500,
        });
        const flushed = await flushFn(3000);

        res.status(200).json({
          success: true,
          data: {
            eventId: eventId ?? null,
            flushed,
          },
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
