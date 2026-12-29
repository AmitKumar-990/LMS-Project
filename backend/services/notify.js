import sendEmail from "../utils/mail.js";
import Enrollment from "../models/Enrollment.js";
import User from "../models/User.js";
export async function notify(course) {
  if (!process.env.EMAIL_USER || process.env.COURSE_EMAILS !== "true") return;
  for await (const row of Enrollment.find({
    courseId: course,
    revoked: { $ne: true },
  }).cursor()) {
    const user = await User.findById(row.studentId).select("email");
    if (user)
      await sendEmail(
        user.email,
        "New course update",
        "A course you follow has a new announcement, class or assignment.",
        process.env.CLIENT_URL + "/course/" + course + "/community",
        "View course",
      ).catch(() => console.error("Course notification failed"));
  }
}
