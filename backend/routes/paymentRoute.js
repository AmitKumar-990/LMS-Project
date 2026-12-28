import { Router } from "express";
import {
  invoice,
  createCheckoutSession,
} from "../controllers/paymentController.js";
import Payment from "../models/Payment.js";
import Enrollment from "../models/Enrollment.js";
import { active } from "../services/access.js";
const router = Router();
router.post("/create-checkout-session", createCheckoutSession);
router.get("/invoice/:id", invoice);
router.get("/status/:id", async (req, res) => {
  const p = await Payment.findOne({
    sessionId: req.params.id,
    studentId: req.user.id,
    status: "succeeded",
  });
  res.json({
    ready: !!(p && (await Enrollment.exists(active(req.user.id, p.courseId)))),
  });
});
export default router;
