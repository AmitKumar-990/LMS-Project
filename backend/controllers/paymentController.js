import { destination } from "../services/billing.js";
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
  if (req.body.courseIds) return checkoutCart(req, res);
  check(typeof req.body.courseId === "string");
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
  const split = destination(course.instructor, amount);
  const key = await reserve(studentId, [courseId]);
  if (await Enrollment.exists(active(studentId, courseId))) {
    await release(key);
    check(false, 409, "Already enrolled");
  }
  const session = await stripe.checkout.sessions.create(
    {
      expires_at: Math.floor(Date.now() / 1000) + 1860,
      ...split,
      mode: "payment",
      payment_method_types: ["card"],
      invoice_creation: { enabled: true },
      ...(process.env.EMAIL_RECEIPTS === "true"
        ? { customer_email: req.user.email }
        : {}),
      metadata: {
        key,
        studentId,
        courseId,
        instructorId: String(course.instructor),
        ...(split.payment_intent_data
          ? { fee: String(split.payment_intent_data.application_fee_amount) }
          : {}),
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
  if (session.metadata?.item0) return fulfillCart(session);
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
        ...(session.metadata.fee != null
          ? { commissionPaise: Number(session.metadata.fee) }
          : {}),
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
  if (event.type === "checkout.session.completed" && obj.mode === "payment")
    await fulfill(obj);
  if (event.type === "charge.refunded") {
    check(typeof obj.payment_intent === "string");
    const rows = await Payment.find({
      $or: [
        { stripePaymentIntentId: obj.payment_intent },
        { cartIntent: obj.payment_intent },
      ],
    }).sort("courseId");
    check(rows.length && rows.length === (rows[0].cartSize || 1), 503);
    let left = obj.amount_refunded;
    for (const p of rows) {
      const gross = p.cartIntent ? Math.round(p.amount * 100) : obj.amount;
      const returned = p.cartIntent ? Math.min(left, gross) : left;
      left -= returned;
      await Payment.updateOne(
        { _id: p.id },
        { $max: { refunded: returned / 100 } },
      );
      if (
        obj.refunded === true ||
        returned >= gross ||
        (gross == null && p.sessionId && returned >= p.amount * 100)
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
    {
      ...(payment.commissionPaise != null
        ? {
            reverse_transfer: true,
            ...(payment.commissionPaise
              ? { refund_application_fee: true }
              : {}),
          }
        : {}),
      payment_intent: payment.cartIntent || payment.stripePaymentIntentId,
    },
    { idempotencyKey: "refund-" + (payment.cartIntent || payment.id) },
  );
}

async function checkoutCart(req, res) {
  const ids = req.body.courseIds,
    studentId = req.user.id;
  check(
    Array.isArray(ids) &&
      ids.length >= 2 &&
      ids.length <= 8 &&
      ids.every((id) => typeof id === "string" && /^[a-f0-9]{24}$/.test(id)),
  );
  check(stripe, 503);
  const courses = await Course.find({
    ...catalog,
    _id: { $in: ids },
    price: { $gt: 0 },
  }).sort("_id");
  check(
    courses.length === ids.length,
    409,
    "Cart changed. Remove unavailable or duplicate items.",
  );
  check(
    !courses.some(
      (c) =>
        destination(c.instructor, Math.round(c.price * 100))
          .payment_intent_data,
    ),
    409,
    "Connected instructors require individual checkout",
  );
  const items = courses.map((c) => [
    c.id,
    String(c.instructor),
    Math.round(c.price * 100),
  ]);
  const key = await reserve(studentId, ids);
  if (await Enrollment.exists(active(studentId, { $in: ids }))) {
    await release(key);
    check(false, 409, "Remove enrolled courses first");
  }
  const session = await stripe.checkout.sessions.create(
    {
      mode: "payment",
      payment_method_types: ["card"],
      invoice_creation: { enabled: true },
      ...(process.env.EMAIL_RECEIPTS === "true"
        ? { customer_email: req.user.email }
        : {}),
      expires_at: Math.floor(Date.now() / 1000) + 1860,
      metadata: {
        key,
        studentId,
        ...Object.fromEntries(
          items.map((item, i) => ["item" + i, item.join(":")]),
        ),
      },
      line_items: courses.map((c, i) => ({
        quantity: 1,
        price_data: {
          currency: "inr",
          unit_amount: items[i][2],
          product_data: { name: c.title },
        },
      })),
      success_url:
        process.env.CLIENT_URL +
        "/payment-success?session={CHECKOUT_SESSION_ID}",
      cancel_url: process.env.CLIENT_URL + "/cart",
    },
    { idempotencyKey: key },
  );
  res.json({ url: session.url });
}
async function fulfillCart(session) {
  const { studentId, key } = session.metadata;
  const items = Object.entries(session.metadata)
    .filter(([k]) => /^item[0-7]$/.test(k))
    .sort()
    .map(([, v]) => v.split(":"));
  check(
    session.mode === "payment" &&
      session.payment_status === "paid" &&
      session.currency === "inr" &&
      session.payment_intent &&
      studentId &&
      key &&
      items.length >= 2 &&
      items.every(
        ([c, i, a]) => c && i && Number.isSafeInteger(+a) && +a > 0,
      ) &&
      items.reduce((n, x) => n + Number(x[2]), 0) === session.amount_total,
  );
  for (const [courseId, instructorId, amount] of items) {
    const payment = await Payment.findOneAndUpdate(
      { stripePaymentIntentId: session.payment_intent + ":" + courseId },
      {
        $setOnInsert: {
          studentId,
          courseId,
          instructorId,
          cartIntent: session.payment_intent,
          cartSize: items.length,
          amountUnit: "rupees",
          amount: Number(amount) / 100,
          status: "succeeded",
          invoiceId: session.invoice,
          sessionId: session.id,
        },
      },
      { upsert: true, new: true },
    );
    if (payment.status === "succeeded") await grant(studentId, courseId);
  }
  await release(key);
}
