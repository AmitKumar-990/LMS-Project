import { issueCompletion } from "../services/certificate.js";
import { Router } from "express";
import Enrollment from "../models/Enrollment.js";
import { active, learning, progress } from "../services/access.js";
import { check } from "../middleware/auth.js";
const router = Router();
router.get("/check/:courseId", async (req, res) =>
  res.json({
    enrolled: !!(await Enrollment.exists(
      active(req.user.id, req.params.courseId),
    )),
  }),
);
router.get("/my", async (req, res) => {
  const list = await Enrollment.find({
    studentId: req.user.id,
    revoked: { $ne: true },
  }).populate("courseId");
  res.json(
    await Promise.all(
      list
        .filter((e) => e.courseId)
        .map(async (e) => ({
          award: e.completedAt
            ? await issueCompletion(e, e.courseId, req.user)
            : null,
          id: e.id,
          course: e.courseId,
          progress: progress(e.courseId, e),
        })),
    ),
  );
});
router
  .route("/progress/:id")
  .get(async (req, res) => {
    const { course, enrollment } = await learning(req.user.id, req.params.id);
    res.json({
      ...enrollment.toJSON(),
      award: enrollment.completedAt
        ? await issueCompletion(enrollment, course, req.user)
        : null,
      progress: progress(course, enrollment),
    });
  })
  .put(async (req, res) => {
    const { course, enrollment } = await learning(req.user.id, req.params.id);
    const { chapter, position, complete } = req.body;
    check(course.chapters.some((c) => c.id === chapter));
    const update = { $set: { lastChapter: chapter } };
    if (position !== undefined) {
      check(Number.isFinite(position) && position >= 0);
      update.$set["positions." + chapter] = position;
    }
    update.$addToSet = {
      days: new Date().toISOString().slice(0, 10),
      ...(complete === true ? { completed: chapter } : {}),
    };
    const e = await Enrollment.findByIdAndUpdate(enrollment.id, update, {
      new: true,
    });
    const percent = progress(course, e);
    const award =
      percent === 100 ? await issueCompletion(e, course, req.user) : null;
    res.json({ progress: percent, award });
  });
export default router;
