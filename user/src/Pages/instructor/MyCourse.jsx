import { useEffect, useState } from "react";
import api from "../../axiosInstance";
import { getMyCourses } from "../../api/courseAPI";
import InstructorStats from "../../component/InstructorStats";

import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";
import CourseCardInstructor from "../../component/CourseCardInstruction";
import { useNavigate } from "react-router-dom";

export default function MyCourses() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState(null);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await getMyCourses();
        setCourses(res.data.courses || []);
      } catch (err) {
        setCourses(false);
        console.error(err);
      }
    };

    fetchCourses();
    api
      .get("/analytics/instructor")
      .then(({ data }) => setStats(data))
      .catch(() => setStats(false));
  }, []);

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
          {/* Page Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-gray-800">My Courses</h1>
              <p className="text-gray-500 mt-1">
                Manage drafts, published courses and archived courses.
              </p>
            </div>
          </div>

          <InstructorStats stats={stats} />
          {!courses ? (
            <p>
              {courses === false
                ? "Could not load courses. Please retry."
                : "Loading courses…"}
            </p>
          ) : courses.length === 0 ? (
            <div className="bg-white p-12 rounded-xl shadow text-center">
              <img
                src="/assets/edu.png"
                alt="No courses"
                className="w-40 mx-auto mb-6"
              />
              <h2 className="text-xl font-semibold text-gray-700">
                No courses yet
              </h2>
              <p className="text-gray-500 mt-2">
                Start building your first course and share your knowledge.
              </p>
              <button
                onClick={() => navigate("/instructor/add-course")}
                className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Create Your First Course
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCardInstructor key={course._id} course={course} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
