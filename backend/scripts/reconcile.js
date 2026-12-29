import "dotenv/config";
import mongoose from "mongoose";
import Stripe from "stripe";
import Payment from "../models/Payment.js";
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
await mongoose.connect(process.env.MONGO_URI);
try {
  for await (const p of Payment.find({
    amountUnit: { $exists: false },
  }).cursor()) {
    const intent = await stripe.paymentIntents.retrieve(
      p.stripePaymentIntentId,
    );
    const value = intent.amount_received;
    const unit =
      intent.currency === "inr" && value > 0 && intent.status === "succeeded"
        ? value === p.amount
          ? "paise"
          : value === Math.round(100 * p.amount)
            ? "rupees"
            : null
        : null;
    console.log(p.id, unit || "manual review");
    if (unit && process.argv.includes("--apply"))
      await Payment.updateOne(
        { _id: p.id, amount: p.amount, amountUnit: { $exists: false } },
        { $set: { amountUnit: unit } },
      );
  }
} finally {
  await mongoose.disconnect();
}
