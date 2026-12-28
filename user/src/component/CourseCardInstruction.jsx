import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { deleteCourse } from "../api/courseAPI";
import { Pencil, Archive, BookOpen } from "lucide-react";

export default function CourseCardInstructor({ course, reload }) {
  const navigate = useNavigate();

  const handleDelete = async () => {
    Swal.fire({
      title: "Archive this course?",
      text: "Existing students retain access.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Archive",
      cancelButtonText: "Cancel",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deleteCourse(course._id);
          Swal.fire("Archived", "Hidden from catalog.", "success");
          if (reload) reload();
          else location.reload();
        } catch (err) {
          Swal.fire(
            "Error",
            err.response?.data?.message || "Delete failed",
            "error",
          );
        }
      }
    });
  };

  return (
    <div className="group flex flex-col h-full bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border">
      {/* IMAGE */}
      <div className="relative h-44 overflow-hidden">
        <img
          src={course.thumbnailUrl || "/assets/edu.png"}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* HOVER OVERLAY */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-4">
          <button
            onClick={() => navigate(`/instructor/course-editor/${course._id}`)}
            className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full"
            title="Edit Course"
          >
            <Pencil size={18} />
          </button>

          <button
            onClick={handleDelete}
            className="bg-red-600 hover:bg-red-700 text-white p-3 rounded-full"
            title="Archive course"
          >
            <Archive size={18} />
          </button>
        </div>
      </div>

      {/* CONTENT */}
      <div className="p-4 flex flex-1 flex-col gap-2">
        <span className="badge capitalize">{course.status}</span>
        <h2 className="font-semibold text-gray-800 line-clamp-2 min-h-[48px]">
          {course.title}
        </h2>

        <p className="text-sm text-gray-500 line-clamp-2">
          {course.description || "No description provided"}
        </p>

        {/* META */}
        <div className="flex items-center justify-between mt-auto pt-3">
          <span className="text-sm font-medium text-blue-600">
            {course.price ? "₹" + course.price.toLocaleString("en-IN") : "Free"}
          </span>

          <span className="flex items-center gap-1 text-sm text-gray-500">
            <BookOpen size={16} />
            {course.chapters?.length || 0}{" "}
            {course.chapters?.length === 1 ? "lesson" : "lessons"}
          </span>
        </div>

        {/* ACTION BUTTON */}
        <button
          onClick={() => navigate(`/instructor/course-editor/${course._id}`)}
          className="mt-4 w-full py-2 rounded-lg border border-blue-600 text-blue-600 font-medium hover:bg-blue-600 hover:text-white transition"
        >
          Manage Course
        </button>
      </div>
    </div>
  );
}
