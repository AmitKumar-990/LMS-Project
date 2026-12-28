import { createElement } from "react";
import { useEffect, useState } from "react";
import api from "../../axiosInstance";
import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";
import StudentsLast7DaysChart from "../../component/charts/StudentLast7DaysChart";
import EarningsLast7DaysChart from "../../component/charts/EarningLast7DaysChart";
import InstructorStats from "../../component/InstructorStats";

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

  return (
    <div className="flex bg-gray-100 min-h-screen">
      <InstructorSidebar />

      <div className="md:ml-64 min-w-0 flex-1">
        <InstructorTopbar />
        <nav className="md:hidden p-4 flex flex-wrap gap-4">
          <a href="/instructor/dashboard">Dashboard</a>
          <a href="/instructor/my-courses">Courses</a>
          <a href="/instructor/add-course">New course</a>
          <a href="/profile">Account</a>
        </nav>

        <div className="p-4 lg:p-8 max-w-[1440px] mx-auto">
          <h1 className="text-3xl font-bold text-gray-800">
            Instructor Dashboard
          </h1>

          <InstructorStats stats={stats} />
          <div className="grid lg:grid-cols-2 gap-5">
            {[
              ["New enrollments", "enrollments", StudentsLast7DaysChart],
              ["Net sales (INR)", "earning", EarningsLast7DaysChart],
            ].map(([title, key, Chart]) => (
              <section key={key} className="panel min-w-0">
                <h2>{title}</h2>
                <p className="text-sm text-slate-500 mb-5">Last 7 days · UTC</p>
                {stats.days.some((day) => day[key]) ? (
                  createElement(Chart, { data: stats.days })
                ) : (
                  <div className="text-center bg-slate-50 py-12 rounded-xl text-slate-500">
                    No {key === "enrollments" ? "new enrollments" : "sales"} in
                    the last 7 days.
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
