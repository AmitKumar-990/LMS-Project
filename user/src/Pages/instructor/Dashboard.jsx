import { useEffect, useState } from "react";
import { getInstructorDashboard } from "../../api/instructorAPI";
import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";
import StudentsLast7DaysChart from "../../component/charts/StudentLast7DaysChart";
import EarningsLast7DaysChart from "../../component/charts/EarningLast7DaysChart";
import { BookOpen, Users, IndianRupee, TrendingUp } from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalStudents: 0,
    totalEarnings: 0,
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getInstructorDashboard();
        setStats({
          totalCourses: data.totalCourses || 0,
          totalStudents: data.totalStudents || 0,
          totalEarnings: data.totalEarnings || 0,
        });
      } catch (err) {
        console.error("Dashboard load failed", err);
      }
    })();
  }, []);

  return (
    <div className="flex bg-gray-100 min-h-screen">
      <InstructorSidebar />

      <div className="ml-64 w-full">
        <InstructorTopbar />

        <div className="p-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Instructor Dashboard
          </h1>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <div className="bg-blue-600 text-white p-6 rounded-xl">
              <BookOpen size={36} />
              <p>Total Courses</p>
              <h2 className="text-4xl font-bold">{stats.totalCourses}</h2>
            </div>

            <div className="bg-emerald-600 text-white p-6 rounded-xl">
              <Users size={36} />
              <p>Total Students</p>
              <h2 className="text-4xl font-bold">{stats.totalStudents}</h2>
            </div>

            <div className="bg-purple-600 text-white p-6 rounded-xl">
              <IndianRupee size={36} />
              <p>Total Earnings</p>
              <h2 className="text-4xl font-bold">
                ₹{(stats.totalEarnings || 0).toLocaleString()}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-10">
            <StudentsLast7DaysChart />
            <EarningsLast7DaysChart />
          </div>
        </div>
      </div>
    </div>
  );
}
