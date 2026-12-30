import { issueCompletion } from "../services/certificate.js";
import { notify } from "../services/notify.js";
import { paymentStages } from "../services/paymentAmounts.js";
import { Router } from "express";
import { Entry } from "../models/Entry.js";
import User from "../models/User.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Payment from "../models/Payment.js";
import Review from "../models/Review.js";
import Test from "../models/TestSession.js";
import { role, check, canTeach } from "../middleware/auth.js";
import { active, progress } from "../services/access.js";
import { refund } from "../controllers/paymentController.js";
import { valid } from "../controllers/testController.js";
const router = Router();
router.get("/", async (req, res) => {
  const author = req.user.id;
  const ids = await Enrollment.distinct("courseId", {
    studentId: author,
    revoked: { $ne: true },
  });
  const tests = await Test.find({ userId: author, completed: true })
    .select(
      "courseId score passed certificate submittedAt createdAt questions._id",
    )
    .populate("courseId", "title");
  const filter =
    req.user.role === "admin"
      ? {}
      : req.user.role === "instructor"
        ? { instructorId: req.user._id }
        : { studentId: req.user._id };
  const payments = await Payment.aggregate([
    { $match: filter },
    { $sort: { createdAt: -1 } },
    ...paymentStages,
    {
      $project: {
        studentId: 1,
        courseId: 1,
        invoiceId: 1,
        commissionPaise: 1,
        cartSize: 1,
        status: 1,
        createdAt: 1,
        amount: 1,
        refunded: 1,
        estimated: 1,
        netPaise: 1,
      },
    },
  ]);
  await Payment.populate(payments, { path: "courseId", select: "title" });
  const notifications = await Entry.find({
    $or: [
      { author, kind: "reminder" },
      {
        course: { $in: ids },
        kind: { $in: ["live", "announcement", "assignment"] },
      },
    ],
  })
    .sort("-createdAt")
    .populate("course", "title");
  const completed = await Enrollment.find({
    studentId: author,
    completedAt: { $ne: null },
    revoked: { $ne: true },
  })
    .populate("courseId", "title instructor")
    .sort("-completedAt");
  const certificates = await Promise.all(
    completed.map((e) =>
      e.award?.code
        ? e.award
        : e.courseId
          ? issueCompletion(e, e.courseId, req.user)
          : null,
    ),
  );
  res.json({
    tests,
    payments,
    notifications,
    certificates: certificates.filter(Boolean),
  });
});
router.get("/admin", role("admin"), async (req, res) => {
  // Disabled users must remain accessible here so admins can re-enable them.
  const accounts = {
    $nor: [{ applicationStatus: "pending", disabled: { $ne: true } }],
  };
  if (req.query.view) {
    const options = {
      accounts: [
        User,
        "name email role approved disabled",
        ["email", "name", "role"],
      ],
      courses: [
        Course,
        "title status category",
        ["title", "status", "category"],
      ],
      reviews: [Review, "", ["review"]],
      activity: [Entry, "", ["text", "kind"], ["audit", "report"]],
      publishing: [Entry, "", ["text", "kind"], ["category", "setting"]],
    };
    check(Object.hasOwn(options, req.query.view));
    const [model, select, fields, kinds] = options[req.query.view];
    const filter =
      model === User ? accounts : kinds ? { kind: { $in: kinds } } : {};
    const q = String(req.query.q || "")
      .trim()
      .slice(0, 100);
    if (q) {
      const search = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = fields.map((k) => ({ [k]: search }));
    }
    const page = Math.max(1, Math.min(parseInt(req.query.page) || 1, 100000));
    const [rows, total] = await Promise.all([
      model
        .find(filter)
        .select(select)
        .sort("-_id")
        .skip((page - 1) * 25)
        .limit(25)
        .lean(),
      model.countDocuments(filter),
    ]);
    return res.json({ rows, total });
  }
  const users = await User.find(accounts).select(
    "name email role approved disabled",
  );
  const courses = await Course.find().select("title status category");
  const reviews = await Review.find();
  const activity = await Entry.find({
    kind: { $in: ["report", "audit", "category", "setting"] },
  }).sort("-createdAt");
  res.json({ users, courses, reviews, activity });
});
router.post("/admin", role("admin"), async (req, res) => {
  const { action, id, text } = req.body;
  switch (action) {
    case "enable":
    case "disable":
      check(id !== req.user.id);
      check(
        await User.findByIdAndUpdate(id, {
          disabled: action === "disable",
          $inc: { version: 1 },
        }),
        404,
      );
      break;
    case "archive":
    case "publish":
      if (action === "publish") {
        const course = await Course.findOne({
          _id: id,
          "chapters.0": { $exists: true },
        });
        check(course, 400, "Add a lesson first");
        check(
          await User.exists({
            _id: course.instructor,
            approved: true,
            role: "instructor",
            disabled: { $ne: true },
          }),
          403,
          "Instructor verification required",
        );
      }
      check(
        await Course.findByIdAndUpdate(id, {
          status: action === "archive" ? "archived" : "published",
        }),
        404,
      );
      break;
    case "remove review":
      await Review.findByIdAndDelete(id);
      break;
    case "refund":
      await refund(await Payment.findById(id));
      break;
    case "category":
    case "setting":
      await Entry.create({ author: req.user.id, kind: action, text });
      break;
    case "remove":
      await Entry.deleteOne({
        _id: id,
        kind: { $in: ["category", "setting", "report"] },
      });
      break;
    default:
      check(false);
  }
  await Entry.create({
    author: req.user.id,
    kind: "audit",
    text: [req.user.id, action, id || text].join(" "),
  });
  res.sendStatus(200);
});
router.get("/settings", async (req, res) =>
  res.json(
    await Entry.find({ kind: { $in: ["category", "setting"] } })
      .select("kind text")
      .sort("-createdAt"),
  ),
);
router.use("/course/:id", async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  check(course, 404);
  req.owner = canTeach(req.user) && course.instructor.equals(req.user._id);
  check(
    req.owner || (await Enrollment.exists(active(req.user.id, course.id))),
    403,
  );
  req.course = course;
  next();
});
import Coupon from "../models/Coupon.js";
router.all("/course/:id/coupons", async (req, res) => {
  check(req.owner, 403);
  const course = req.course.id;
  if (req.method === "POST") {
    const { code, percent, expires } = req.body;
    check(new Date(expires) > new Date());
    await Coupon.create({ course, code, percent, expires });
  } else if (req.method === "DELETE") {
    await Coupon.deleteOne({ course, _id: req.body.id });
  }
  res.json(await Coupon.find({ course }));
});
router.get("/course/:id", async (req, res) => {
  const course = req.course.id;
  const filter = req.owner
    ? { course, kind: { $nin: ["note", "bookmark", "reminder", "report"] } }
    : {
        course,
        $or: [
          { author: req.user.id },
          {
            kind: { $in: ["discussion", "live", "announcement", "assignment"] },
          },
        ],
      };
  if (!req.owner) {
    const submissions = await Entry.distinct("_id", {
      author: req.user.id,
      course,
      kind: "submission",
    });
    filter.$or.push({ kind: "feedback", parent: { $in: submissions } });
  }
  const entries = await Entry.find(filter)
    .populate("author", "name")
    .sort("-createdAt");
  const attempts = req.owner
    ? await Test.find({ courseId: course, completed: true })
        .select("userId score questions._id passed submittedAt")
        .sort("-submittedAt")
        .lean()
    : [];
  const students = req.owner
    ? (
        await Enrollment.find({
          courseId: course,
          revoked: { $ne: true },
        }).populate("studentId", "name")
      ).map((e) => ({
        name: e.studentId?.name,
        joined: e.createdAt,
        lastActive: e.days.at(-1),
        assessment: attempts.find((t) => String(t.userId) === e.studentId?.id)
          ?.passed,
        progress: progress(req.course, e),
      }))
    : [];
  res.json({ entries, students });
});
router.post("/course/:id", async (req, res) => {
  const { kind, text, parent, chapter, position, due } = req.body;
  const course = req.course.id;
  check(
    [
      "discussion",
      "report",
      ...(req.owner
        ? ["live", "announcement", "assignment", "feedback", "question"]
        : ["submission", "note", "bookmark", "reminder"]),
    ].includes(kind),
  );
  if (kind === "live")
    check(
      typeof text === "string" &&
        /^https:\/\/(meet\.google\.com|meet\.jit\.si|([a-z0-9-]+\.)?zoom\.us)\//.test(
          text,
        ) &&
        Date.parse(due) > Date.now(),
      400,
      "Enter a future meeting with a Meet, Jitsi or Zoom link",
    );
  if (kind === "question") {
    let q;
    try {
      q = JSON.parse(text);
    } catch {
      check(false);
    }
    check(q && valid(q));
  }
  if (kind === "submission" || kind === "feedback")
    check(
      await Entry.exists({
        _id: parent,
        course,
        kind: kind === "submission" ? "assignment" : "submission",
      }),
    );
  if (chapter) check(req.course.chapters.some((c) => c.equals(chapter)));
  check(typeof text === "string" && text.trim());
  res.json(
    await Entry.create({
      author: req.user.id,
      kind,
      text,
      parent,
      course,
      chapter,
      position,
      due,
    }),
  );
  if (["announcement", "assignment", "live"].includes(kind))
    notify(course).catch(() => console.error("Notifications unavailable"));
});
export default router;
