import { useEffect, useState } from "react";
import api from "../../axiosInstance";
import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";
import StudentsLast7DaysChart from "../../component/charts/StudentLast7DaysChart";
import EarningsLast7DaysChart from "../../component/charts/EarningLast7DaysChart";
import { BookOpen, Users, IndianRupee } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api
      .get("/analytics/instructor")
      .then(({ data }) => setStats(data))
      .catch(() => setStats(false));
  }, []);
  if (!stats)
    return (
      <p className="p-16">
        {stats === false
          ? "Dashboard unavailable. Reload to retry."
          : "Loading analytics…"}
      </p>
    );
  const { totalCourses } = stats;
  return (
    <div className="flex bg-gray-100 min-h-screen">
      <InstructorSidebar />

      <div className="md:ml-64 w-full">
        <InstructorTopbar />
        <nav className="md:hidden p-4 flex flex-wrap gap-4">
          <a href="/instructor/dashboard">Dashboard</a>
          <a href="/instructor/my-courses">Courses</a>
          <a href="/instructor/add-course">New course</a>
          <a href="/profile">Account</a>
        </nav>

        <div className="p-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Instructor Dashboard
          </h1>

          {/* Small Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-white p-6 rounded-xl shadow flex items-center gap-4">
              <BookOpen className="text-blue-600" size={36} />
              <div>
                <p className="text-gray-500 text-sm">Total Courses</p>
                <h2 className="text-2xl font-bold">{totalCourses}</h2>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow flex items-center gap-4">
              <Users className="text-emerald-600" size={36} />
              <div>
                <p className="text-gray-500 text-sm">Total Students</p>
                <h2 className="text-2xl font-bold">{stats.totalStudents}</h2>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow flex items-center gap-4">
              <IndianRupee className="text-purple-600" size={36} />
              <div>
                <p className="text-gray-500 text-sm">Net sales (before fees)</p>
                <h2 className="text-2xl font-bold">
                  ₹{(stats.totalEarnings || 0).toLocaleString()}
                </h2>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-10">
            <StudentsLast7DaysChart data={stats.days} />
            <EarningsLast7DaysChart data={stats.days} />
          </div>
        </div>
      </div>
    </div>
  );
}
