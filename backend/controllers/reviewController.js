import Enrollment from "../models/Enrollment.js";
import { active } from "../services/access.js";
import { check } from "../middleware/auth.js";
import Review from "../models/Review.js";

export const addReview = async (req, res) => {
  const { courseId, rating, review } = req.body;
  const studentId = req.user.id;

  check(await Enrollment.exists(active(studentId, courseId)), 403);
  check(Number.isInteger(rating) && typeof review === "string");
  const newReview = await Review.findOneAndUpdate(
    { courseId, studentId },
    { rating, review },
    { new: true, upsert: true, runValidators: true },
  );
  res.json(newReview);
};

export const getCourseReviews = async (req, res) => {
  const reviews = await Review.find({ courseId: req.params.courseId }).populate(
    "studentId",
    "name",
  );
  res.json(reviews);
};
