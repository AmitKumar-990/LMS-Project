import mongoose from "mongoose";
const schema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },
  code: {
    type: String,
    uppercase: true,
    trim: true,
    match: /^[A-Z0-9_-]{3,32}$/,
    required: true,
  },
  percent: {
    type: Number,
    min: 1,
    max: 95,
    required: true,
    validate: Number.isInteger,
  },
  expires: { type: Date, required: true },
});
schema.index({ course: 1, code: 1 }, { unique: true });
export default mongoose.model("Coupon", schema);
