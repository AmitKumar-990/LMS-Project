import { useNavigate } from "react-router-dom";

import { PlayCircle, ShoppingCart, Eye } from "lucide-react";

export default function CourseCardStudent({ course }) {
  const navigate = useNavigate();
  const enrolled = course.enrolled;
  return (
    <div
      onClick={() => navigate(`/course/${course._id}`)}
      className="
        group flex flex-col h-full bg-white rounded-2xl border shadow-sm
        hover:shadow-xl hover:-translate-y-1
        transition-all duration-300 cursor-pointer
        overflow-hidden
      "
    >
      {/* Thumbnail */}
      <div className="relative h-44 overflow-hidden">
        <img
          loading="lazy"
          decoding="async"
          src={course.thumbnailUrl || "/assets/edu.png"}
          alt={course.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Enrolled Badge */}
        {enrolled && (
          <span className="absolute top-3 left-3 bg-green-600 text-white text-xs px-3 py-1 rounded-full shadow">
            Enrolled
          </span>
        )}

        {/* Hover Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-3">
          {enrolled ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/course/${course._id}/content`);
              }}
              className="px-5 py-2 bg-green-600 text-white rounded-lg flex items-center gap-2 hover:bg-green-700"
            >
              <PlayCircle size={18} />
              Continue
            </button>
          ) : (
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/buy/${course._id}`);
              }}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700"
            >
              <ShoppingCart size={18} />
              {course.price ? "Buy now" : "Enroll free"}
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/course/${course._id}`);
            }}
            className="px-4 py-2 bg-gray-900 text-white rounded-lg flex items-center gap-2 hover:bg-black"
          >
            <Eye size={18} />
            Preview
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-1 flex-col gap-2">
        <h3 className="text-lg font-semibold text-gray-800 line-clamp-2 min-h-[52px]">
          {course.title}
        </h3>

        <p className="text-sm text-gray-500">
          By {course.instructor?.name || "Instructor"}
        </p>

        <div className="mt-auto pt-2 flex items-center justify-between">
          <span className="text-xl font-bold text-blue-600">
            {course.price ? "₹" + course.price.toLocaleString("en-IN") : "Free"}
          </span>

          <span className="text-sm text-gray-400">
            {course.chapters?.length || 0}{" "}
            {course.chapters?.length === 1 ? "lesson" : "lessons"}
          </span>
        </div>
      </div>
    </div>
  );
}
