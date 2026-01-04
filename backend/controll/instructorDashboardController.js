import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Payment from "../models/Payment.js";
import mongoose from "mongoose";

export const getInstructorDashboard = async (req, res) => {
  try {
    const instructorId = req.user._id;

    // 1️⃣ Total Courses
    const totalCourses = await Course.countDocuments({
      instructor: instructorId,
    });

    // 2️⃣ Get instructor courses
    const courses = await Course.find(
      { instructor: instructorId },
      "_id"
    );

    const courseIds = courses.map((c) => c._id);

    // 3️⃣ Total Students (unique)
    const totalStudents = await Enrollment.distinct("studentId", {
      courseId: { $in: courseIds },
    });

    // 4️⃣ Total Earnings
    const earningsAgg = await Payment.aggregate([
      {
        $match: {
          instructorId: new mongoose.Types.ObjectId(instructorId),
          status: "succeeded",
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
        },
      },
    ]);

    const totalEarnings = earningsAgg[0]?.total || 0;

    // 5️⃣ Students last 7 days
    const studentsLast7Days = await Enrollment.aggregate([
      {
        $match: {
          courseId: { $in: courseIds },
          createdAt: {
            $gte: new Date(new Date().setDate(new Date().getDate() - 7)),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // 6️⃣ Earnings last 7 days
    const earningsLast7Days = await Payment.aggregate([
      {
        $match: {
          instructorId: new mongoose.Types.ObjectId(instructorId),
          status: "succeeded",
          createdAt: {
            $gte: new Date(new Date().setDate(new Date().getDate() - 7)),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          amount: { $sum: "$amount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      totalCourses,
      totalStudents: totalStudents.length,
      totalEarnings,
      studentsLast7Days,
      earningsLast7Days,
    });
  } catch (err) {
    console.error("Instructor dashboard error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
