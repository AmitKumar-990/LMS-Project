import Course from "../models/Course.js";
import { candidate, stage, loadLessons } from "../services/courseReview.js";
import User from "../models/User.js";
import Enrollment from "../models/Enrollment.js";
import { active, catalog } from "../services/access.js";
import { canTeach, check } from "../middleware/auth.js";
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
  const course = new Course({ instructor: req.user.id, status: "pending" });
  edit(course, req.body);
  course.revision = {
    state: "pending",
    fields: {},
    chapters: [],
    token: crypto.randomUUID(),
  };
  res.status(201).json(candidate(await course.save()));
}
export async function getMyCourses(req, res) {
  res.json({
    courses: (
      await Course.find({ instructor: req.user.id })
        .select("+revision +versions")
        .sort("-createdAt")
    ).map(candidate),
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
  let course = await Course.findById(req.params.id)
    .select("+revision +versions")
    .populate("instructor", "name")
    .lean();
  check(course, 404);
  course.status ??= "published";
  course.difficulty ??= "Beginner";
  course.enrolledCount = await Enrollment.countDocuments({
    courseId: course._id,
    revoked: { $ne: true },
  });
  const owner =
    canTeach(req.user) && String(course.instructor?._id) === req.user?.id;
  const reviewing = req.user?.role === "admin" && req.query.review === "1";
  if (owner || reviewing) course = candidate(course);
  else delete course.revision;
  const member =
    req.user && (await Enrollment.exists(active(req.user.id, course._id)));
  check(
    owner ||
      reviewing ||
      member ||
      !course.status ||
      course.status === "published",
    404,
  );
  if (owner || reviewing) res.set("Cache-Control", "private, no-store");
  await loadLessons(course);
  course.chapters = course.chapters.map((c) => {
    if (!owner && !reviewing && !member && !c.preview)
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
  }).select("+revision +versions");
  check(c, 404);
  const draft = candidate(c);
  const validated = new Course(draft);
  validated.status = "pending";
  edit(validated, req.body);
  await validated.validate();
  const changes = { ...c.revision?.fields };
  for (const key of fields)
    if (req.body[key] !== undefined) changes[key] = validated[key];
  const chapters = req.body.chapters ?? draft.chapters;
  if (req.body.chapters !== undefined)
    check(
      Array.isArray(chapters) && chapters.every((id) => typeof id === "string"),
    );
  check(
    Array.isArray(chapters) &&
      JSON.stringify([...chapters].map(String).sort()) ===
        JSON.stringify(draft.chapters.map(String).sort()),
    409,
    "Reload before reordering",
  );
  const { status } = req.body;
  if (status === "published") check(chapters.length, 400, "Add a lesson first");
  const state = ["draft", "archived"].includes(status) ? status : "pending";
  const saved = await stage(c, chapters, changes, state);
  res.json(await loadLessons(saved));
}
export async function deleteCourse(req, res) {
  check(
    await Course.findOneAndUpdate(
      { _id: req.params.id, instructor: req.user.id },
      { status: "archived", $unset: { revision: 1 } },
    ),
    404,
  );
  res.json({ message: "Archived" });
}
