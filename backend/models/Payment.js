// models/Payment.js
import mongoose from "mongoose";

const { Schema } = mongoose;

const PaymentSchema = new Schema(
  {
    stripePaymentIntentId: {
      type: String,
      required: true,
      unique: true,
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    instructorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    courseId: {
      type: Schema.Types.ObjectId,
      ref: "Course",
      required: true,
    },
    amountUnit: { type: String, enum: ["rupees", "paise"] },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "inr",
    },
    status: {
      type: String,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    invoiceId: String,
    sessionId: String,
    cartIntent: { type: String, index: true },
    commissionPaise: Number,
    cartSize: Number,
    refunded: { type: Number, default: 0 },
    raw: {
      type: Object, // optional full Stripe response
    },
  },
  { strict: true },
);

PaymentSchema.index({ studentId: 1, createdAt: -1 });
PaymentSchema.index({ instructorId: 1, createdAt: -1 });
export default mongoose.model("Payment", PaymentSchema);
