import Chapter from "../models/Chapter.js";
import Course from "../models/Course.js";

// --------------------- CREATE CHAPTER ---------------------
export const createChapter = async (req, res, next) => {
  try {
    const { courseId, title, description } = req.body;

    const course = await Course.findById(courseId).populate(
      "instructor",
      "_id name email",
    );

    if (!course) return res.status(404).json({ message: "Course not found" });

    if (course.instructor._id.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    const chapter = await Chapter.create({ courseId, title, description });

    await Course.updateOne(
      { _id: course.id },
      { $addToSet: { chapters: chapter.id } },
    );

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
        chapter[key] = value;
      }
    }
    await chapter.save();
    res.json(chapter);
  } catch (err) {
    next(err);
  }
};

// --------------------- DELETE CHAPTER ---------------------
export const deleteChapter = async (req, res, next) => {
  try {
    const chapter = await Chapter.findById(req.params.id).populate({
      path: "courseId",
      populate: { path: "instructor", select: "_id name email" },
    });

    if (!chapter) return res.status(404).json({ message: "Chapter not found" });

    if (!chapter.courseId || !chapter.courseId.instructor) {
      return res.status(400).json({ message: "Invalid course or instructor" });
    }

    if (chapter.courseId.instructor._id.toString() !== req.user.id)
      return res.status(403).json({ message: "Forbidden" });

    await Course.findByIdAndUpdate(chapter.courseId._id, {
      $pull: { chapters: chapter._id },
    });

    // Keep detached lesson records for recovery.

    res.json({ message: "Chapter deleted" });
  } catch (err) {
    next(err);
  }
};
