import { Router } from "express";
import {
  getFirebaseMaskedStatus,
  verifyFirebaseProjectConnection,
} from "../config/firebase.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/error.js";

const router = Router();
router.use(requireAuth, requireRole("Super Admin"));

router.get(
  "/firebase",
  asyncHandler(async (_req, res) => {
    res.json(getFirebaseMaskedStatus());
  })
);

router.post(
  "/firebase/test",
  asyncHandler(async (_req, res) => {
    const result = await verifyFirebaseProjectConnection();
    res.status(result.ok ? 200 : 503).json(result);
  })
);

export default router;
