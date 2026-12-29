import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    billingCustomer: String,
    version: { type: Number, default: 0 },
    disabled: Boolean,
    approved: Boolean,
    avatar: { type: String, select: false },
    name: {
      type: String,
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      select: false,
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
    },

    role: {
      type: String,
      enum: ["student", "instructor", "admin"],
      default: "student",
    },

    resetToken: {
      select: false,
      type: String,
      default: null,
    },

    resetTokenExpiry: {
      type: Date,
      default: null,
    },
  },

  {
    timestamps: true,
  },
);

export default mongoose.models.User || mongoose.model("User", userSchema);
