import { useEffect, useState } from "react";
import { getAllCourses } from "../api/courseAPI";
import CourseCardStudent from "../component/CourseCardStudent";
import Navbar from "../component/home/Navbar";

export default function ExploreCourses() {
  const [sort, setSort] = useState("newest");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [difficulty, setDifficulty] = useState("All");
  const [priceRange, setPriceRange] = useState(["", ""]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({
    courses: [],
    total: 0,
    categories: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      getAllCourses({
        page,
        q: query,
        sort,
        category,
        difficulty,
        min: priceRange[0],
        max: priceRange[1],
      })
        .then(({ data }) => {
          if (active) {
            setResult(data);
            setError("");
          }
        })
        .catch(() => {
          if (active) setError("Could not load courses");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, sort, query, category, difficulty, priceRange]);
  const { courses: paginated, total } = result;
  const categories = ["All", ...result.categories.filter(Boolean)];
  const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];
  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <>
      <Navbar />

      <div className="min-h-screen bg-blue-50/40 p-4 md:p-10 mt-20">
        <div className="max-w-[1400px] mx-auto">
          <h1 className="font-bold text-3xl text-slate-900 mb-6">
            Explore courses
          </h1>
          <div className="panel catalog-filters">
            {/* Search */}
            <div className="search">
              <input
                aria-label="Search courses"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search for courses, topics or instructors..."
                className="w-full px-4 py-3 border rounded-xl 
            focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              />
            </div>

            {/* Categories */}
            <div className="categories flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setPage(1);
                  }}
                  className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all
                ${
                  category === cat
                    ? "bg-blue-600 text-white shadow"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Difficulty */}
            <div>
              <select
                aria-label="Difficulty"
                value={difficulty}
                onChange={(e) => {
                  setDifficulty(e.target.value);
                  setPage(1);
                }}
                className="px-4 py-2 border rounded-xl shadow-sm"
              >
                {difficulties.map((d) => (
                  <option key={d} value={d}>
                    {d === "All" ? "All levels" : d}
                  </option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div className="flex items-center gap-3">
              <input
                type="number"
                aria-label="Minimum price in rupees"
                placeholder="₹ Min"
                value={priceRange[0]}
                onChange={(e) => (
                  setPage(1),
                  setPriceRange([e.target.value, priceRange[1]])
                )}
                className="w-24 px-3 py-2 border rounded-xl shadow-sm"
                min={0}
              />
              <span className="text-gray-500 font-medium">to</span>
              <input
                type="number"
                aria-label="Maximum price in rupees"
                placeholder="₹ Max"
                value={priceRange[1]}
                onChange={(e) => (
                  setPage(1),
                  setPriceRange([priceRange[0], e.target.value])
                )}
                className="w-24 px-3 py-2 border rounded-xl shadow-sm"
                min={0}
              />
            </div>
          </div>

          <label>
            Sort by{" "}
            <select
              className="border p-2 rounded-lg"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="newest">Newest</option>
              <option value="low">Price · low first</option>
              <option value="high">Price · high first</option>
            </select>
          </label>
          {loading && (
            <div
              aria-hidden="true"
              className="grid grid-cols-2 lg:grid-cols-4 gap-4"
            >
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 rounded-xl motion-safe:animate-pulse bg-slate-200"
                />
              ))}
            </div>
          )}
          <div className="mt-7 mb-4 text-slate-600" role="status">
            {loading
              ? "Loading courses…"
              : error ||
                (!total
                  ? "No courses match these filters."
                  : `Showing ${(page - 1) * 12 + 1}–${(page - 1) * 12 + paginated.length} of ${total} courses`)}
          </div>
          {!loading && !error && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {paginated.map((course) => (
                <CourseCardStudent key={course._id} course={course} />
              ))}
            </div>
          )}
          {/* 🔄 PAGINATION */}
          {!loading && !error && totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10 text-sm">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 rounded-xl bg-white border shadow disabled:opacity-40"
              >
                Previous
              </button>

              <div className="px-2 py-2 rounded-xl border bg-white shadow text-gray-700 font-semibold">
                Page {page} of {totalPages}
              </div>

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 rounded-xl bg-white border shadow disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
