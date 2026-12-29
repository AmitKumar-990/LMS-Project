import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { issue, profile } from "../middleware/auth.js";
import crypto from "crypto";
import sendEmail from "../utils/mail.js";

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (
      !["student", "instructor"].includes(role) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password) > 72 ||
      typeof email !== "string" ||
      !name?.trim()
    )
      return res
        .status(400)
        .json({ message: "Enter valid details and a password of 8–72 bytes" });
    const exist = await User.findOne({ email });
    if (exist) return res.status(400).json({ message: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role,
    });

    res.status(201).json({ message: "User registered", user: profile(user) });
  } catch (err) {
    res.status(500).json({ message: "Unable to process request" });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: String(email) }).select(
      "+password +avatar",
    );
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Incorrect password" });

    if (user.disabled) return res.sendStatus(403);
    res.json({ token: issue(user), user: profile(user) });
  } catch (err) {
    res.status(500).json({ message: "Unable to process request" });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) return res.status(404).json({ message: "Email not registered" });

    const resetToken = crypto.randomBytes(32).toString("hex");

    user.resetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetTokenExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save();

    const resetLink = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    await sendEmail(
      user.email,
      "Reset your password",
      `<p>Click the link to reset your password:</p>
       <a href="${resetLink}">${resetLink}</a>`,
    );

    res.json({ message: "Reset link sent to email" });
  } catch (err) {
    res.status(500).json({ message: "Unable to process request" });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const user = await User.findOne({
      resetToken: crypto
        .createHash("sha256")
        .update(String(token))
        .digest("hex"),
      resetTokenExpiry: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ message: "Link is not valid " });

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword) > 72
    )
      return res.sendStatus(400);
    user.version = (user.version || 0) + 1;
    user.password = await bcrypt.hash(newPassword, 10);
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;

    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    res.status(500).json({ message: "Unable to process request" });
  }
};
