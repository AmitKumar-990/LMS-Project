import mongoose from "mongoose";

const EnrollmentSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course",
    required: true,
  },
  completed: [mongoose.Schema.Types.ObjectId],
  lastChapter: mongoose.Schema.Types.ObjectId,
  positions: { type: Map, of: Number },
  days: [String],
  completedAt: Date,
  award: {
    code: { type: String, unique: true, sparse: true },
    student: String,
    title: String,
    instructor: String,
    issued: Date,
  },
  revoked: Boolean,
  createdAt: { type: Date, default: Date.now },
});

EnrollmentSchema.index({ studentId: 1, courseId: 1 }, { unique: true });

EnrollmentSchema.index({ courseId: 1, revoked: 1 });
export default mongoose.model("Enrollment", EnrollmentSchema);
