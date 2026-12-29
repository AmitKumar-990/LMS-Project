import Course from "../models/Course.js";
import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";
import { active, catalog } from "../services/access.js";
import { check } from "../middleware/auth.js";
import { delivery } from "./contentController.js";
const fields = [
  "title",
  "description",
  "category",
  "price",
  "thumbnailUrl",
  "difficulty",
  "language",
  "objectives",
  "prerequisites",
  "passMark",
  "minutes",
  "promoUrl",
];
function edit(c, body) {
  for (const key of fields) if (body[key] !== undefined) c[key] = body[key];
  check(c.title?.trim() && c.price != null);
}
export async function createCourse(req, res) {
  const course = new Course({ instructor: req.user.id, status: "draft" });
  edit(course, req.body);
  res.status(201).json(await course.save());
}
export async function getMyCourses(req, res) {
  res.json({
    courses: await Course.find({ instructor: req.user.id }).sort("-createdAt"),
  });
}
export async function getAllCourses(req, res) {
  const { q, category, difficulty, min, max } = req.query;
  const filter = { $and: [catalog] };
  if (category && category !== "All") filter.category = String(category);
  if (difficulty === "Beginner")
    filter.$and.push({
      $or: [{ difficulty: "Beginner" }, { difficulty: { $exists: false } }],
    });
  else if (difficulty && difficulty !== "All")
    filter.difficulty = String(difficulty);
  if (min || max)
    filter.price = { $gte: Number(min || 0), $lte: Number(max || 999999) };
  if (q) {
    const search = new RegExp(
      String(q)
        .slice(0, 80)
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );
    const ids = await User.distinct("_id", {
      name: search,
      role: "instructor",
    });
    filter.$and.push({
      $or: [
        { title: search },
        { description: search },
        { instructor: { $in: ids } },
      ],
    });
  }
  res.vary("Authorization");
  if (!req.headers.authorization)
    res.set("Cache-Control", "public, max-age=15, must-revalidate");
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const [courses, total, categories] = await Promise.all([
    Course.find(filter)
      .sort(
        req.query.sort === "low"
          ? "price _id"
          : req.query.sort === "high"
            ? "-price _id"
            : "-createdAt _id",
      )
      .skip((page - 1) * 12)
      .limit(12)
      .populate("instructor", "name")
      .lean(),
    Course.countDocuments(filter),
    Course.distinct("category", catalog),
  ]);
  const enrolled = req.user
    ? await Enrollment.distinct(
        "courseId",
        active(req.user.id, { $in: courses.map((c) => c._id) }),
      )
    : [];
  res.json({
    courses: courses.map((c) => ({
      ...c,
      enrolled: enrolled.some((id) => id.equals(c._id)),
    })),
    total,
    categories,
  });
}
export async function getCourseById(req, res) {
  const course = await Course.findById(req.params.id)
    .populate("instructor", "name")
    .populate("chapters")
    .lean();
  check(course, 404);
  course.status ??= "published";
  course.difficulty ??= "Beginner";
  course.enrolledCount = await Enrollment.countDocuments({
    courseId: course._id,
    revoked: { $ne: true },
  });
  const owner = String(course.instructor?._id) === req.user?.id;
  const member =
    req.user && (await Enrollment.exists(active(req.user.id, course._id)));
  check(
    owner || member || !course.status || course.status === "published",
    404,
  );
  course.chapters = course.chapters.map((c) => {
    if (!owner && !member && !c.preview)
      return {
        _id: c._id,
        title: c.title,
        section: c.section,
        videoDuration: c.videoDuration,
      };
    return { ...c, videoUrl: delivery(c.videoUrl), pdfUrl: delivery(c.pdfUrl) };
  });
  res.json(course);
}
export async function updateCourse(req, res) {
  const c = await Course.findOne({
    _id: req.params.id,
    instructor: req.user.id,
  });
  check(c, 404);
  edit(c, req.body);
  if (req.body.chapters) {
    check(
      JSON.stringify([...req.body.chapters].sort()) ===
        JSON.stringify(c.chapters.map(String).sort()),
      409,
      "Reload before reordering",
    );
    c.chapters = req.body.chapters;
  }
  if (req.body.status) {
    if (req.body.status === "published" && c.status !== "published") {
      check(c.chapters.length, 400, "Add a lesson first");
      check(
        process.env.REQUIRE_APPROVAL !== "true" || req.user.approved,
        403,
        "Instructor approval required",
      );
    }
    if (req.body.status === "pending")
      check(
        c.chapters.length &&
          (process.env.REQUIRE_APPROVAL !== "true" || req.user.approved),
        403,
        "Add a lesson and get instructor approval first",
      );
    c.status =
      process.env.REQUIRE_COURSE_REVIEW === "true" &&
      req.body.status === "published" &&
      c.status !== "published"
        ? "pending"
        : req.body.status;
  }
  await c.save();
  res.json(await c.populate("chapters"));
}
export async function deleteCourse(req, res) {
  check(
    await Course.findOneAndUpdate(
      { _id: req.params.id, instructor: req.user.id },
      { status: "archived" },
    ),
    404,
  );
  res.json({ message: "Archived" });
}
