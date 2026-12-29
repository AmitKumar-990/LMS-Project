import { Router } from "express";
import multer from "multer";
import sharp from "sharp";
import {
  randomBytes,
  randomUUID,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import User from "../models/User.js";
import { check, role } from "../middleware/auth.js";
import { limit } from "../middleware/safety.js";
const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fields: 2, fieldSize: 100, fileSize: 5 * 1024 * 1024 },
});
const maxAge = 30 * 86400000;
function key() {
  const value = process.env.VERIFICATION_KEY;
  check(
    /^[a-f0-9]{64}$/i.test(value || ""),
    503,
    "Document upload is unavailable. Contact support.",
  );
  return Buffer.from(value, "hex");
}
function seal(data, id) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(id));
  const encrypted = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]);
}
function open(data, id) {
  const cipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]);
}
export function expireDocuments() {
  return User.updateMany(
    {
      applicationStatus: "pending",
      submittedAt: { $lte: new Date(Date.now() - maxAge) },
    },
    {
      $set: { applicationStatus: "expired" },
      $unset: { proof: 1, submission: 1 },
    },
  );
}
const eligible = {
  role: { $in: ["student", "instructor"] },
  approved: { $ne: true },
  disabled: { $ne: true },
};
router.post(
  "/",
  limit(4, 3600000),
  (req, res, next) => {
    check(req.user.role !== "admin" && !req.user.approved, 403);
    key();
    upload.single("document")(req, res, (err) => {
      if (err)
        return res
          .status(400)
          .json({ message: "Choose one JPEG or PNG up to 5 MB." });
      next();
    });
  },
  async (req, res) => {
    check(
      req.file &&
        req.body.consent === "true" &&
        ["Degree", "Teaching certificate", "Professional credential"].includes(
          req.body.kind,
        ),
      400,
      "Select a credential and confirm ownership.",
    );
    let image;
    try {
      const input = sharp(req.file.buffer, {
        limitInputPixels: 20000000,
        failOn: "warning",
      });
      const meta = await input.metadata();
      if (["jpeg", "png"].includes(meta.format) && !meta.pages)
        image = await input
          .rotate()
          .resize({
            width: 2200,
            height: 2200,
            fit: "inside",
            withoutEnlargement: true,
          })
          .flatten({ background: "#fff" })
          .jpeg({ quality: 90 })
          .toBuffer();
    } catch {
      image = null;
    }
    check(image, 400, "Upload a readable JPEG or PNG under 20 megapixels.");
    const submission = randomUUID();
    const updated = await User.updateOne(
      { _id: req.user._id, ...eligible, applicationStatus: { $ne: "pending" } },
      {
        $set: {
          applicationStatus: "pending",
          submission,
          submittedAt: new Date(),
          applicantName: req.user.name,
          credential: req.body.kind,
          proof: seal(image, req.user.id + submission),
        },
        $unset: { reviewReason: 1 },
      },
    );
    check(
      updated.modifiedCount,
      409,
      "Application already submitted. Refresh to see its status.",
    );
    res.status(201).json({ status: "pending" });
  },
);
router.delete("/", async (req, res) => {
  const result = await User.updateOne(
    { _id: req.user._id, ...eligible, applicationStatus: "pending" },
    {
      $set: { applicationStatus: "draft" },
      $unset: { proof: 1, submission: 1 },
    },
  );
  check(result.modifiedCount, 409);
  res.sendStatus(204);
});
router.use(role("admin"));
const pending = () => ({
  ...eligible,
  applicationStatus: "pending",
  submittedAt: { $gt: new Date(Date.now() - maxAge) },
  proof: { $exists: true },
});
router.get("/", async (req, res) => {
  const { status = "pending", q = "", page = "1" } = req.query;
  check(
    ["pending", "approved", "rejected"].includes(status) &&
      typeof q === "string" &&
      q.length <= 100 &&
      typeof page === "string" &&
      /^[1-9]\d{0,5}$/.test(page),
  );
  const waiting = status === "pending";
  const filter = waiting
    ? pending()
    : { applicationStatus: status, reviewedAt: { $ne: null } };
  if (q.trim()) {
    const phrase = new RegExp(
      q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    filter.$or = [
      { applicantName: phrase },
      { email: phrase },
      { credential: phrase },
    ];
  }
  const list = User.find(filter)
    .select("applicantName email credential submittedAt")
    .sort(waiting ? "submittedAt _id" : "-reviewedAt -_id");
  if (!Object.keys(req.query).length) return res.json(await list.limit(50));
  if (!waiting)
    list
      .select("reviewedAt reviewReason reviewedBy")
      .populate({ path: "reviewedBy", model: User, select: "name" });
  const size = 10;
  const total = await User.countDocuments(filter);
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Number(page), pages);
  const rows = await list.skip((current - 1) * size).limit(size);
  res.json({ rows, total, page: current, pages });
});
router.get("/:id", async (req, res) => {
  const u = await User.findOne({ ...pending(), _id: req.params.id }).select(
    "+proof +submission",
  );
  check(u, 404);
  const image = open(u.proof, u.id + u.submission);
  res.json({
    image: "data:image/jpeg;base64," + image.toString("base64"),
    submission: u.submission,
    applicantName: u.applicantName,
    email: u.email,
    submittedAt: u.submittedAt,
    credential: u.credential,
  });
});
router.post("/:id", async (req, res) => {
  const { decision, submission, reason, confirmed } = req.body;
  check(
    req.params.id !== req.user.id &&
      typeof submission === "string" &&
      ["approve", "reject"].includes(decision),
  );
  const approved = decision === "approve";
  if (approved)
    check(confirmed === true, 400, "Confirm the credential review first.");
  else
    check(
      typeof reason === "string" && reason.trim() && reason.length <= 300,
      400,
      "Give a short reason for rejection.",
    );
  const result = await User.updateOne(
    {
      ...pending(),
      _id: req.params.id,
      submission,
      ...(approved ? { $expr: { $eq: ["$name", "$applicantName"] } } : {}),
    },
    {
      $set: {
        approved,
        role: approved ? "instructor" : "student",
        applicationStatus: approved ? "approved" : "rejected",
        reviewReason: approved ? "" : reason.trim(),
        reviewedAt: new Date(),
        reviewedBy: req.user._id,
      },
      $unset: { proof: 1, submission: 1 },
      ...(approved ? { $inc: { version: 1 } } : {}),
    },
  );
  check(
    result.modifiedCount,
    409,
    "Application changed or expired. Reload the queue.",
  );
  res.sendStatus(204);
});
export default router;
