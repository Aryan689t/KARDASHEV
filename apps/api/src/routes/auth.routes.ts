import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { authMeLimiter } from "../middleware/rateLimit";

const authRouter = Router();

authRouter.get(
  "/me",
  authMeLimiter,
  authenticate,
  authorize("educator", "technical_admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      data: req.auth,
    });
  }
);

export { authRouter };
