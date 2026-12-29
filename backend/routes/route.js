import express from "express";
import {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
} from "../controllers/authcontrol.js";

const router = express.Router();

// Existing Auth Routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

import { authMiddleware, profile, check } from "../middleware/auth.js";
import bcrypt from "bcryptjs";
router.get("/me", authMiddleware, (req, res) => res.json(profile(req.user)));
router.put("/me", authMiddleware, async (req, res) => {
  const { name, password, currentPassword } = req.body;
  const user = await req.user.constructor
    .findById(req.user.id)
    .select("+password +avatar");
  if (req.body.avatar !== undefined) {
    check(
      typeof req.body.avatar === "string" &&
        req.body.avatar.length < 100000 &&
        /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(req.body.avatar),
    );
    user.avatar = req.body.avatar;
  }
  if (name) {
    check(typeof name === "string" && name.trim().length > 0);
    check(
      user.applicationStatus !== "pending" || user.name === name.trim(),
      409,
      "Withdraw your pending application before changing your name.",
    );
    user.name = name.trim();
  }
  if (password) {
    check(
      typeof password === "string" &&
        password.length >= 8 &&
        Buffer.byteLength(password) <= 72 &&
        (await bcrypt.compare(String(currentPassword), user.password)),
      400,
      "Check current password and new password length",
    );
    user.password = await bcrypt.hash(password, 12);
    user.version = (user.version || 0) + 1;
  }
  await user.save();
  res.json(profile(user));
});
export default router;
