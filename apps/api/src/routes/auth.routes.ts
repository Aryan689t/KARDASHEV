import { Router } from "express";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";

const authRouter = Router();

authRouter.get(
  "/me",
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
