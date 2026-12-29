import mongoose from "mongoose";

const TestSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },

  certificate: { type: String, unique: true, sparse: true },
  questions: [
    {
      question: String,
      options: [String],
      correctAnswer: Number,
    },
  ],

  expiresAt: Date,
  passMark: Number,
  passed: Boolean,
  submittedAt: Date,
  activeKey: { type: String, unique: true, sparse: true },
  answers: [Number],
  score: Number,
  completed: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("TestSession", TestSessionSchema);
