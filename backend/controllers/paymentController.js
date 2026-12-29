import { reserve, release } from "../services/reserve.js";
import User from "../models/User.js";
import sendEmail from "../utils/mail.js";
import Coupon from "../models/Coupon.js";
import Stripe from "stripe";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Payment from "../models/Payment.js";
import { catalog, active } from "../services/access.js";
import { check } from "../middleware/auth.js";
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
async function grant(studentId, courseId) {
  const changed = await Enrollment.updateOne(
    { studentId, courseId },
    { $set: { revoked: false } },
    { upsert: true },
  );
  if (
    (changed.upsertedCount || changed.modifiedCount) &&
    process.env.EMAIL_USER
  ) {
    const user = await User.findById(studentId);
    if (user)
      sendEmail(
        user.email,
        "Enrollment confirmed",
        "Your course is ready. Find your payment receipts in your profile.",
        process.env.CLIENT_URL + "/my-courses",
        "Start learning",
      ).catch(() => console.error("Enrollment email failed"));
  }
}
export async function createCheckoutSession(req, res) {
  const course = await Course.findOne({ ...catalog, _id: req.body.courseId });
  check(course, 404);
  const studentId = req.user.id,
    courseId = course.id;
  check(
    !(await Enrollment.exists(active(studentId, courseId))),
    409,
    "Already enrolled",
  );
  if (course.price === 0) {
    await grant(studentId, courseId);
    return res.json({ url: "/my-courses" });
  }
  check(stripe, 503);
  let amount = Math.round(course.price * 100);
  if (req.body.coupon) {
    const coupon = await Coupon.findOne({
      course: courseId,
      code: String(req.body.coupon).trim().toUpperCase(),
      expires: { $gt: new Date() },
    });
    check(coupon, 400, "Invalid or expired coupon");
    amount = Math.round((amount * (100 - coupon.percent)) / 100);
  }
  check(amount > 0);
  const key = await reserve(studentId, [courseId]);
  if (await Enrollment.exists(active(studentId, courseId))) {
    await release(key);
    check(false, 409, "Already enrolled");
  }
  const session = await stripe.checkout.sessions.create(
    {
      expires_at: Math.floor(Date.now() / 1000) + 1860,
      mode: "payment",
      payment_method_types: ["card"],
      invoice_creation: { enabled: true },
      metadata: {
        key,
        studentId,
        courseId,
        instructorId: String(course.instructor),
        amount: String(amount),
      },
      line_items: [
        {
          price_data: {
            currency: "inr",
            unit_amount: amount,
            product_data: { name: course.title },
          },
          quantity: 1,
        },
      ],
      success_url:
        process.env.CLIENT_URL +
        "/payment-success?session={CHECKOUT_SESSION_ID}",
      cancel_url: process.env.CLIENT_URL + "/buy/" + course.id,
    },
    { idempotencyKey: key },
  );
  res.json({ url: session.url });
}
export async function fulfill(session) {
  const { studentId, courseId, instructorId, amount } = session.metadata || {};
  check(
    studentId &&
      courseId &&
      instructorId &&
      session.mode === "payment" &&
      session.payment_status === "paid" &&
      session.currency === "inr" &&
      session.amount_subtotal === Number(amount) &&
      session.amount_total ===
        Number(amount) - (session.total_details?.amount_discount || 0) &&
      session.payment_intent,
    400,
  );
  const payment = await Payment.findOneAndUpdate(
    { stripePaymentIntentId: session.payment_intent },
    {
      $setOnInsert: {
        studentId,
        courseId,
        instructorId,
        amountUnit: "rupees",
        amount: session.amount_total / 100,
        status: "succeeded",
        invoiceId: session.invoice,
        sessionId: session.id,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
  if (payment.status === "succeeded") await grant(studentId, courseId);
  if (session.metadata.key) await release(session.metadata.key);
}
export async function stripeWebhook(req, res) {
  check(stripe && process.env.STRIPE_WEBHOOK_SECRET, 503);
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    return res.sendStatus(400);
  }
  const obj = event.data.object;
  if (event.type === "checkout.session.completed") await fulfill(obj);
  if (event.type === "charge.refunded") {
    const p = await Payment.findOneAndUpdate(
      { stripePaymentIntentId: obj.payment_intent },
      { $max: { refunded: obj.amount_refunded / 100 } },
      { new: true },
    );
    check(p, 503);
    if (
      obj.refunded === true ||
      (Number.isInteger(obj.amount) && obj.amount_refunded >= obj.amount) ||
      (obj.amount == null && p.sessionId && p.refunded >= p.amount)
    ) {
      await Payment.updateOne({ _id: p.id }, { status: "refunded" });
      if (
        !(await Payment.exists({
          courseId: p.courseId,
          studentId: p.studentId,
          status: "succeeded",
        }))
      )
        await Enrollment.updateOne(
          { courseId: p.courseId, studentId: p.studentId },
          { revoked: true },
        );
    }
  }
  res.sendStatus(200);
}
export async function invoice(req, res) {
  const p = await Payment.findOne({
    _id: req.params.id,
    studentId: req.user.id,
  });
  check(p?.invoiceId && stripe, 404);
  const bill = await stripe.invoices.retrieve(p.invoiceId);
  check(bill.invoice_pdf, 409, "Invoice not ready yet");
  res.json({ url: bill.invoice_pdf });
}
export async function refund(payment) {
  check(stripe && payment?.status === "succeeded", 409);
  return stripe.refunds.create(
    { payment_intent: payment.stripePaymentIntentId },
    { idempotencyKey: "refund-" + payment.id },
  );
}
