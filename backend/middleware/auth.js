import jwt from "jsonwebtoken";
import User from "../models/User.js";
export function check(
  condition,
  status = 400,
  publicMessage = "Invalid input",
) {
  if (!condition)
    throw Object.assign(new Error(publicMessage), { status, publicMessage });
}
export const canTeach = (u) => u?.role === "instructor" && u.approved === true;
export const profile = ({
  _id,
  name,
  email,
  role,
  avatar,
  approved,
  applicationStatus,
  reviewReason,
}) => ({
  _id,
  name,
  email,
  role: role === "instructor" && !approved ? "student" : role,
  applicationStatus:
    applicationStatus ||
    (role === "instructor" && !approved ? "draft" : undefined),
  reviewReason,
  avatar,
});
export const issue = (u) =>
  jwt.sign({ id: u.id, version: u.version || 0 }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
export async function optional(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (token) {
    let data;
    try {
      data = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return next();
    }
    const user = await User.findById(data.id).select(
      req.originalUrl.startsWith("/api/auth/me") ? "+avatar" : "",
    );
    if (user && !user.disabled && (user.version || 0) === (data.version || 0))
      req.user = user;
  }
  next();
}
export function authMiddleware(req, res, next) {
  if (req.user) return next();
  return optional(req, res, () =>
    req.user ? next() : res.status(401).json({ message: "Sign in required" }),
  );
}
export const role = (r) => (req, res, next) => {
  check(
    r === "instructor" ? canTeach(req.user) : req.user.role === r,
    403,
    "Permission denied",
  );
  next();
};
