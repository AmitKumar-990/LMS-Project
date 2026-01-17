import { useEffect, useState } from "react";
import axios from "axios";
import { getInstructorDashboard } from "../../api/instructorAPI";
import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";
import StudentsLast7DaysChart from "../../component/charts/StudentLast7DaysChart";
import EarningsLast7DaysChart from "../../component/charts/EarningLast7DaysChart";
import { BookOpen, Users, IndianRupee } from "lucide-react";

export default function Dashboard() {
  const [totalCourses, setTotalCourses] = useState(0);
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalEarnings: 0,
  });

  useEffect(() => {
    const instructorId = localStorage.getItem("userId");

    const fetchCourses = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/api/course/instructor/${instructorId}`
        );
        setTotalCourses(res.data.courses?.length || 0);
      } catch (err) {
        console.error("Failed to load instructor courses", err);
      }
    };

    const fetchDashboardStats = async () => {
      try {
        const { data } = await getInstructorDashboard();
        setStats({
          totalStudents: data.totalStudents || 0,
          totalEarnings: data.totalEarnings || 0,
        });
      } catch (err) {
        console.error("Dashboard stats load failed", err);
      }
    };

    fetchCourses();
    fetchDashboardStats();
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
                <h2 className="text-2xl font-bold">
                  {stats.totalStudents}
                </h2>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow flex items-center gap-4">
              <IndianRupee className="text-purple-600" size={36} />
              <div>
                <p className="text-gray-500 text-sm">Total Earnings</p>
                <h2 className="text-2xl font-bold">
                  ₹{(stats.totalEarnings || 0).toLocaleString()}
                </h2>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-10">
            <StudentsLast7DaysChart />
            <EarningsLast7DaysChart />
          </div>
        </div>
      </div>
    </div>
  );
}
