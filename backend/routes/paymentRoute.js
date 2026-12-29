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
  if (p?.cartSize) {
    const rows = await Payment.find({
      sessionId: p.sessionId,
      studentId: req.user.id,
    });
    return res.json({
      ready:
        rows.length === p.cartSize &&
        (await Enrollment.countDocuments(
          active(req.user.id, { $in: rows.map((x) => x.courseId) }),
        )) === p.cartSize,
      cart: rows.map((x) => String(x.courseId)),
    });
  }
  res.json({
    cart: p ? [String(p.courseId)] : [],
    ready: !!(p && (await Enrollment.exists(active(req.user.id, p.courseId)))),
  });
});
export default router;
