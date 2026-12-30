import Chapter from "../models/Chapter.js";
import { randomUUID } from "node:crypto";
import Course from "../models/Course.js";
import User from "../models/User.js";
import { check } from "../middleware/auth.js";

export function candidate(course) {
  const { revision, ...live } = course.toObject ? course.toObject() : course;
  if (!revision) return live;
  return {
    ...live,
    ...revision.fields,
    chapters: revision.chapters,
    versions: revision.versions,
    status: revision.state,
    reviewReason: revision.reason,
    reviewToken: revision.token,
    liveStatus: live.status,
  };
}

// Stable lesson IDs keep progress, notes and bookmarks attached to the lesson.
export async function loadLessons(course) {
  const { versions = {}, chapters } = course;
  const ids = chapters.map((id) => versions[id] || id);
  const docs = await Chapter.find({
    _id: { $in: ids },
    courseId: course._id,
  }).lean();
  const lookup = new Map(docs.map((doc) => [String(doc._id), doc]));
  course.chapters = ids.map((id, i) => {
    const doc = lookup.get(String(id));
    check(doc, 409, "A chapter is missing. Reload the course.");
    return { ...doc, _id: chapters[i], id: String(chapters[i]) };
  });
  delete course.versions;
  return course;
}

// Only switch the public chapter references after review. Each edit invalidates
// any open review, including edits made while the admin is watching a video.
export async function stage(
  course,
  chapters,
  fields = course.revision?.fields || {},
  state = "pending",
  versions = course.revision?.versions || course.versions || {},
) {
  const revision = { versions, fields, chapters, state, token: randomUUID() };
  const update = { revision };
  if (!["published", "archived"].includes(course.status))
    update.status = state === "pending" ? "pending" : "draft";
  if (state === "archived") update.status = "archived";
  const saved = await Course.findOneAndUpdate(
    {
      _id: course._id,
      updatedAt: course.updatedAt,
      "revision.token": course.revision?.token ?? null,
    },
    { $set: update },
    { new: true },
  ).select("+revision");
  check(saved, 409, "Course changed. Reload and try again.");
  return candidate(saved);
}

export async function decide({ id, action, token, text }) {
  check(typeof token === "string", 409, "Open the latest submission first");
  const filter = {
    _id: id,
    "revision.token": token,
    "revision.state": "pending",
  };
  const c = await Course.findOne(filter).select("+revision");
  check(c, 409, "Submission changed. Open it again.");
  let update;
  if (action === "publish") {
    check(c.revision.chapters.length, 400, "Add a lesson first");
    check(
      await User.exists({
        _id: c.instructor,
        approved: true,
        role: "instructor",
        disabled: { $ne: true },
      }),
      403,
      "Instructor verification required",
    );
    update = {
      $set: {
        ...c.revision.fields,
        chapters: c.revision.chapters,
        versions: c.revision.versions || {},
        status: "published",
      },
      $unset: { revision: 1 },
    };
  } else {
    check(
      typeof text === "string" && text.trim() && text.length <= 500,
      400,
      "Give a reason (up to 500 characters)",
    );
    update = {
      $set: {
        "revision.state": "rejected",
        "revision.reason": text.trim(),
        ...(c.status === "pending" ? { status: "draft" } : {}),
      },
    };
  }
  check(
    await Course.findOneAndUpdate(filter, update, { runValidators: true }),
    409,
    "Submission changed. Open it again.",
  );
}
