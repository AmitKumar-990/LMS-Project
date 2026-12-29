import { check } from "../middleware/auth.js";
import Stripe from "stripe";
import User from "../models/User.js";
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;
const price = process.env.TUTOR_PRICE_ID;
const accounts = JSON.parse(process.env.CONNECT_ACCOUNTS_JSON || "{}");
export function destination(instructor, amount) {
  const account = accounts[String(instructor)];
  if (!account) return {};
  const rate = Number(process.env.COMMISSION_BPS);
  check(
    Number.isInteger(rate) &&
      rate >= 0 &&
      rate < 10000 &&
      /^acct_[a-zA-Z0-9]+$/.test(account),
    503,
  );
  return {
    payment_intent_data: {
      application_fee_amount: Math.floor((amount * rate) / 10000),
      transfer_data: { destination: account },
    },
  };
}
export async function member(user) {
  if (!price) return true;
  if (!user.billingCustomer) return false;
  check(stripe, 503);
  const result = await stripe.subscriptions.list({
    customer: user.billingCustomer,
    status: "active",
    price,
    limit: 1,
  });
  return result.data.length > 0;
}
export async function billing(req, res) {
  const user = req.user,
    account = user.role === "instructor" && accounts[user.id];
  if (req.method === "GET") {
    const payouts = account
      ? (
          await stripe.payouts.list({ limit: 20 }, { stripeAccount: account })
        ).data
          .filter((p) => p.currency === "inr")
          .map((p) => ({
            date: p.arrival_date,
            status: p.status,
            amount: p.amount,
          }))
      : null;
    return res.json({
      payouts,
      enabled: !!price,
      active: !!price && (await member(user)),
      portal: !!user.billingCustomer,
    });
  }
  check(
    stripe &&
      price &&
      process.env.ENABLE_TUTOR === "true" &&
      process.env.GEMINI_API_KEY,
    503,
  );
  const url = process.env.CLIENT_URL + "/profile";
  if (req.body.portal) {
    check(user.billingCustomer);
    return res.json({
      url: (
        await stripe.billingPortal.sessions.create({
          customer: user.billingCustomer,
          return_url: url,
        })
      ).url,
    });
  }
  check(!(await member(user)), 409, "Already subscribed");
  if (!user.billingCustomer) {
    const customer = await stripe.customers.create(
      { metadata: { student: user.id }, email: user.email },
      { idempotencyKey: "member-" + user.id },
    );
    await User.updateOne(
      { _id: user.id },
      { $set: { billingCustomer: customer.id } },
    );
    user.billingCustomer = customer.id;
  }
  const checkout = await stripe.checkout.sessions.create(
    {
      mode: "subscription",
      customer: user.billingCustomer,
      line_items: [{ price, quantity: 1 }],
      success_url: url,
      cancel_url: url,
    },
    {
      idempotencyKey:
        "tutor-" + user.id + "-" + Math.floor(Date.now() / 86400000),
    },
  );
  res.json({ url: checkout.url });
}
