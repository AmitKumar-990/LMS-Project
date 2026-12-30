import { courseNotice } from "../../courseNotice";
import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import Swal from "sweetalert2";

import InstructorSidebar from "../../component/InstructorSidebar";
import InstructorTopbar from "../../component/InstructorTopbar";

import OverviewTab from "../../component/editor/OverviewTab";
import ChaptersTab from "../../component/editor/ChapterTab";
import MediaTab from "../../component/editor/MediaTab";
import SettingsTab from "../../component/editor/SettingsTab";

import { getCourseById as apiGetCourse } from "../../api/courseAPI";
import { LayoutDashboard, ListVideo, Settings } from "lucide-react";

const tabs = [
  { key: "Overview", icon: <LayoutDashboard size={18} /> },
  { key: "Chapters", icon: <ListVideo size={18} /> },
  { key: "Settings", icon: <Settings size={18} /> },
];

export default function CourseEditor() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("Overview");
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchCourse = useCallback(async () => {
    try {
      const { data } = await apiGetCourse(id);
      setCourse(data);
    } catch (err) {
      Swal.fire(err.response?.data?.message || "Failed to load course");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white px-6 py-4 rounded-xl shadow text-gray-700">
          Loading course editor...
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <p className="text-gray-600">Course not found</p>
      </div>
    );
  }

  return (
    <div className="flex bg-gray-100 min-h-screen">
      {/* Sidebar */}
      <div className="hidden md:block">
        <InstructorSidebar />
      </div>

      <div className="md:ml-64 min-w-0 flex-1">
        <InstructorTopbar />
        <nav className="md:hidden p-4 flex flex-wrap gap-4">
          <a href="/instructor/dashboard">Dashboard</a>
          <a href="/instructor/my-courses">Courses</a>
          <a href="/instructor/add-course">New course</a>
          <a href="/profile">Account</a>
        </nav>

        <div className="p-3 lg:p-6 max-w-7xl mx-auto">
          {/* Header */}
          <div className="bg-white rounded-xl shadow p-6 mb-6">
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-800">
                  {course.title}
                </h1>
                <p className="text-gray-500 mt-1">
                  {course.status === "pending"
                    ? courseNotice
                    : course.reviewReason
                      ? "Changes requested · " + course.reviewReason
                      : "Manage your course content and settings"}
                  {course.liveStatus === "published" &&
                    " Students still see the approved version."}
                </p>

                <div className="flex flex-wrap gap-3 mt-3 text-sm">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full">
                    {course.price
                      ? "₹" + course.price.toLocaleString("en-IN")
                      : "Free"}
                  </span>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full">
                    {course.category || "Uncategorized"}
                  </span>
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full">
                    <span className="capitalize">{course.status}</span>
                    {course.status === "published" &&
                      !course.chapters.length &&
                      " · Hidden until a lesson is added"}
                  </span>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap shrink-0 bg-gray-100 p-1 rounded-lg">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-2 sm:px-4 py-2 rounded-lg text-sm [&>svg]:hidden sm:[&>svg]:block transition font-medium ${
                      activeTab === tab.key
                        ? "bg-blue-600 text-white shadow"
                        : "text-gray-700 hover:bg-white"
                    }`}
                  >
                    {tab.icon}
                    {tab.key}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="editor">
            {activeTab === "Overview" && (
              <OverviewTab course={course} refresh={fetchCourse} />
            )}

            {activeTab === "Chapters" && (
              <ChaptersTab
                key={JSON.stringify(course.chapters)}
                course={course}
                refresh={fetchCourse}
              />
            )}

            {activeTab === "Settings" && (
              <>
                <SettingsTab course={course} refresh={fetchCourse} />
                <MediaTab course={course} refresh={fetchCourse} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
