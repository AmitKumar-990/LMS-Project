import { createElement } from "react";
import { BookOpen, Users, GraduationCap, IndianRupee } from "lucide-react";
export default function InstructorStats({ stats }) {
  if (!stats)
    return (
      <p role="status">
        {stats === false ? "Analytics unavailable" : "Loading analytics…"}
      </p>
    );
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 my-6">
      {[
        [BookOpen, "Total courses", stats.totalCourses, "text-blue-600"],
        [Users, "Unique students", stats.totalStudents, "text-emerald-600"],
        [
          GraduationCap,
          "Active enrollments",
          stats.totalEnrollments,
          "text-indigo-600",
        ],
        [
          IndianRupee,
          stats.estimated ? "Estimated net sales" : "Net sales before fees",
          new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
          }).format(stats.totalEarnings),
          "text-violet-600",
        ],
      ].map(([Icon, label, value, color]) => (
        <div className="panel flex flex-wrap gap-3 items-center" key={label}>
          {createElement(Icon, { className: color, size: 26 })}
          <div>
            <p className="text-sm text-slate-600">{label}</p>
            <strong className="text-2xl">{value}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}
