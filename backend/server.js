import verification, { expireDocuments } from "./routes/verification.js";
import { contract } from "./services/openapi.js";
import { report } from "./services/alerts.js";
import learningRoutes from "./routes/learning.js";
import { safety, limit } from "./middleware/safety.js";
import "dotenv/config";
import express from "express";

import cors from "cors";
import connectDB from "./config/db.js";
import passport from "passport";
import "./config/googleConfig.js";

import authRoutes from "./routes/route.js";
import googleRoutes from "./routes/googleroute.js";
import courseRoutes from "./routes/courseRoutes.js";
import chapterRoutes from "./routes/chapterRoutes.js";
import contentRoutes from "./routes/contentRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import paymentRoutes from "./routes/paymentRoute.js";
import enrollmentRoutes from "./routes/enrollmentRoutes.js";
import testRoutes from "./routes/testRoutes.js";

import review from "./routes/reviewRoutes.js";
import wishlist from "./routes/wishlistRoutes.js";
import workspace from "./routes/workspace.js";
import { stripeWebhook } from "./controllers/paymentController.js";
import { authMiddleware as auth, role } from "./middleware/auth.js";
import { pathToFileURL } from "node:url";

export const app = express();
app.disable("x-powered-by");
app.use(safety);
app.post("/api/auth/{*path}", limit(30, 900000));
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook,
);
app.use(express.json({ limit: "256kb" }));
app.use(passport.initialize());
app.get("/health", (_, res) => res.json({ ok: true }));
app.get("/openapi.json", (_, res) => res.json(contract()));
app.use("/api/auth", authRoutes);
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
  app.use("/api", googleRoutes);
app.use("/api/learning", learningRoutes);
app.use("/api/course", courseRoutes);
app.use("/api/chapter", auth, role("instructor"), chapterRoutes);
app.use("/api/content", auth, role("instructor"), contentRoutes);
app.use("/api/analytics", auth, role("instructor"), analyticsRoutes);
app.use("/api/payments", auth, paymentRoutes);
app.use("/api/enrollments", auth, enrollmentRoutes);
app.use("/api/test", auth, testRoutes);
app.use("/api/reviews", review);
app.use("/api/wishlist", auth, wishlist);
app.use("/api/verification", auth, verification);
app.use("/api/workspace", auth, workspace);
app.use((req, res) => res.status(404).json({ message: "Not found" }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status =
    err.code === 11000
      ? 409
      : err.name === "CastError" ||
          err.name === "ValidationError" ||
          err.name === "MulterError"
        ? 400
        : err.status || 500;
  report({
    requestId: res.get("X-Request-ID"),
    method: req.method,
    status,
    error: err.name,
    route: req.route?.path,
  });
  res.status(status).json({
    message:
      status >= 500
        ? "Service unavailable. Try again later."
        : err.publicMessage || "Invalid request",
  });
});
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  for (const key of ["MONGO_URI", "JWT_SECRET", "CLIENT_URL"])
    if (!process.env[key]) throw Error("Missing " + key);
  await connectDB();
  const cleanup = () =>
    expireDocuments().catch(() => console.error("Credential cleanup failed"));
  cleanup();
  setInterval(cleanup, 3600000).unref();
  app.listen(process.env.PORT || 5000);
}
