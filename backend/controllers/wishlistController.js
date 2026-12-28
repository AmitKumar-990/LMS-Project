import Enrollment from "../models/Enrollment.js";
import Wishlist from "../models/Wishlist.js";

export const toggleWishlist = async (req, res) => {
  const { courseId } = req.body;
  const studentId = req.user.id;

  const exists = await Wishlist.findOne({ studentId, courseId });

  if (req.body.saved === false || (exists && req.body.saved !== true)) {
    await Wishlist.deleteOne({ studentId, courseId });
    return res.json({ saved: false });
  }

  await Wishlist.updateOne(
    { studentId, courseId },
    { $setOnInsert: { studentId, courseId } },
    { upsert: true },
  );
  res.json({ saved: true });
};

export const getWishlist = async (req, res) => {
  const studentId = req.user.id;
  const items = await Wishlist.find({ studentId })
    .sort("-createdAt")
    .populate({
      path: "courseId",
      populate: { path: "instructor", select: "name" },
    });
  const enrolled = new Set(
    (
      await Enrollment.distinct("courseId", {
        studentId,
        revoked: { $ne: true },
      })
    ).map(String),
  );
  res.json(
    items
      .filter((w) => w.courseId)
      .map((w) => ({ ...w.toObject(), enrolled: enrolled.has(w.courseId.id) })),
  );
};
