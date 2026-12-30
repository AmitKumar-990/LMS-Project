import { candidate, stage } from "../services/courseReview.js";
import { check } from "../middleware/auth.js";
import Chapter from "../models/Chapter.js";
import Course from "../models/Course.js";

// --------------------- CREATE CHAPTER ---------------------
export const createChapter = async (req, res, next) => {
  try {
    const { courseId, title, description } = req.body;

    const course = await Course.findById(courseId)
      .select("+revision +versions")
      .populate("instructor", "_id name email");

    if (!course) return res.status(404).json({ message: "Course not found" });

    if (course.instructor._id.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    const chapter = await Chapter.create({ courseId, title, description });

    await stage(course, [...candidate(course).chapters, chapter._id]);
    res.status(201).json(chapter);
  } catch (err) {
    next(err);
  }
};

// --------------------- UPDATE CHAPTER ---------------------
export const updateChapter = async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.id).populate({
      path: "courseId",
      select: "+revision +versions",
      populate: { path: "instructor", select: "_id name email" },
    });

    if (!chapter) {
      return res.status(404).json({ message: "Chapter not found" });
    }

    if (!chapter.courseId || !chapter.courseId.instructor) {
      return res.status(400).json({ message: "Invalid course or instructor" });
    }

    if (chapter.courseId.instructor._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const course = chapter.courseId;
    const { chapters: ids, versions = {} } = candidate(course);
    check(
      ids.some((id) => String(id) === chapter.id),
      409,
      "Reload the editor",
    );
    const current = versions[chapter.id]
      ? await Chapter.findById(versions[chapter.id])
      : chapter;
    const copy = current.toObject({ depopulate: true });
    delete copy._id;
    delete copy.createdAt;
    delete copy.updatedAt;
    for (const key of [
      "title",
      "description",
      "videoUrl",
      "thumbnailUrl",
      "pdfUrl",
      "videoDuration",
      "preview",
      "section",
      "transcript",
    ]) {
      if (req.body[key] !== undefined) {
        const value = req.body[key];
        if (
          ["pdfUrl", "videoUrl"].includes(key) &&
          value &&
          !(
            typeof value === "string" &&
            value.startsWith(
              "asset:" +
                (key === "videoUrl" ? "video" : "image") +
                ":lms/" +
                req.user.id +
                "/",
            ) &&
            /^[a-zA-Z0-9_-]+:[a-zA-Z0-9]+$/.test(value.split("/").at(-1)) &&
            value.split("/").length === 3
          )
        )
          return res.sendStatus(400);
        copy[key] = value;
      }
    }
    const replacement = await Chapter.create(copy);
    await stage(course, ids, undefined, "pending", {
      ...versions,
      [chapter.id]: replacement._id,
    });
    res.json({ ...replacement.toObject(), _id: chapter._id });
  } catch (err) {
    next(err);
  }
};

// --------------------- DELETE CHAPTER ---------------------
export const deleteChapter = async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.id).populate({
      path: "courseId",
      select: "+revision +versions",
      populate: { path: "instructor", select: "_id name email" },
    });

    if (!chapter) return res.status(404).json({ message: "Chapter not found" });

    if (!chapter.courseId || !chapter.courseId.instructor) {
      return res.status(400).json({ message: "Invalid course or instructor" });
    }

    if (chapter.courseId.instructor._id.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    const ids = candidate(chapter.courseId).chapters;
    const remaining = ids.filter((id) => String(id) !== chapter.id);
    check(remaining.length < ids.length, 409, "Reload the editor");
    await stage(chapter.courseId, remaining);
    // Keep detached lesson records for recovery.

    res.json({ message: "Chapter deleted" });
  } catch (err) {
    next(err);
  }
};
