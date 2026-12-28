import mongoose from "mongoose";
const id = mongoose.Schema.Types.ObjectId;
export const Entry = mongoose.model(
  "Entry",
  new mongoose.Schema(
    {
      author: { type: id, ref: "User", required: true },
      course: { type: id, ref: "Course" },
      kind: { type: String, required: true },
      text: { type: String, maxLength: 6000, required: true },
      parent: { type: id, ref: "Entry" },
      chapter: id,
      position: Number,
      due: Date,
      read: Boolean,
    },
    { timestamps: true },
  ),
);
