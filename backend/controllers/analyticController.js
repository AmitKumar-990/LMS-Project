import { paymentStages } from "../services/paymentAmounts.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Payment from "../models/Payment.js";
export async function getInstructorStats(req, res) {
  const ids = await Course.distinct("_id", { instructor: req.user.id });
  const filter = { courseId: { $in: ids }, revoked: { $ne: true } };
  const range = [7, 30, 90].includes(Number(req.query.days))
    ? Number(req.query.days)
    : 7;
  const days = Array.from({ length: range }, (_, i) =>
    new Date(Date.now() - (range - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10),
  );
  const date = {
    $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" },
  };

  const [totalEnrollments, students, counts, earnings] = await Promise.all([
    Enrollment.countDocuments(filter),
    Enrollment.distinct("studentId", filter),
    Enrollment.aggregate([
      { $match: { ...filter, createdAt: { $gte: new Date(days[0]) } } },
      { $group: { _id: date, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { instructorId: req.user._id, status: "succeeded" } },
      ...paymentStages,
      {
        $facet: {
          all: [
            {
              $group: {
                _id: null,
                estimated: { $max: "$estimated" },
                total: { $sum: "$netPaise" },
              },
            },
          ],
          daily: [
            { $match: { createdAt: { $gte: new Date(days[0]) } } },
            { $group: { _id: date, total: { $sum: "$netPaise" } } },
          ],
        },
      },
    ]),
  ]);
  res.json({
    totalEnrollments,
    totalCourses: ids.length,
    totalStudents: students.length,
    estimated: !!earnings[0].all[0]?.estimated,
    totalEarnings: (earnings[0].all[0]?.total || 0) / 100,
    days: days.map((day) => ({
      day: day.slice(5),
      enrollments: counts.find((c) => c._id === day)?.count || 0,
      earning: (earnings[0].daily.find((c) => c._id === day)?.total || 0) / 100,
    })),
  });
}
