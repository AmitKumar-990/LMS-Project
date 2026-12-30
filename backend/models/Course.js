import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema(
  {
    versions: { type: mongoose.Schema.Types.Mixed, select: false },
    revision: { type: mongoose.Schema.Types.Mixed, select: false },
    title: { type: String, required: true },
    description: String,
    category: String,
    price: {
      type: Number,
      min: 0,
      max: 999999,
      default: 0,
      validate: (v) => Number(v.toFixed(2)) === v,
    },
    status: {
      type: String,
      enum: ["draft", "pending", "published", "archived"],
      // Existing courses without a status were already public.
      default: "published",
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    promoUrl: String,
    language: String,
    prerequisites: String,
    objectives: String,
    passMark: { type: Number, min: 1, max: 100, default: 60 },
    minutes: { type: Number, min: 1, max: 180, default: 30 },
    thumbnailUrl: String,
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    chapters: [{ type: mongoose.Schema.Types.ObjectId, ref: "Chapter" }],
  },
  { timestamps: true },
);

CourseSchema.index({ status: 1, category: 1, createdAt: -1 });
export default mongoose.model("Course", CourseSchema);
