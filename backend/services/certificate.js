import { randomUUID } from "node:crypto";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";

// Only call for a recorded completion or after checking all current lessons.
export async function issueCompletion(enrollment, course, student) {
  if (enrollment.award?.code) return enrollment.award;
  const instructor = await User.findById(course.instructor).select("name");
  const issued = enrollment.completedAt || new Date();
  const award = {
    code: randomUUID(),
    student: student.name,
    title: course.title,
    instructor: instructor?.name,
    issued,
  };
  const active = {
    _id: enrollment.id,
    studentId: student.id,
    revoked: { $ne: true },
  };
  const updated = await Enrollment.findOneAndUpdate(
    { ...active, "award.code": { $exists: false } },
    { $set: { completedAt: issued, award } },
    { new: true },
  );
  return (updated || (await Enrollment.findOne(active)))?.award;
}
