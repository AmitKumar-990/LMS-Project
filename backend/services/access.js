import { loadLessons } from "./courseReview.js";
import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import { check } from "../middleware/auth.js";
export const active = (studentId, courseId) => ({
  studentId,
  courseId,
  revoked: { $ne: true },
});
export const catalog = {
  "chapters.0": { $exists: true },
  $or: [{ status: "published" }, { status: { $exists: false } }],
};
export async function learning(studentId, courseId) {
  const [course, enrollment] = await Promise.all([
    Course.findById(courseId)
      .select("+versions")
      .then((c) => c?.toObject()),
    Enrollment.findOne(active(studentId, courseId)),
  ]);
  check(course && enrollment, 403, "Enroll first");
  course.id = String(course._id);
  await loadLessons(course);
  return { course, enrollment };
}
export function progress(course, e) {
  const done = new Set(e.completed.map(String));
  const count = course.chapters.filter((c) => done.has(String(c._id))).length;
  return course.chapters.length
    ? Math.floor((100 * count) / course.chapters.length)
    : 0;
}
