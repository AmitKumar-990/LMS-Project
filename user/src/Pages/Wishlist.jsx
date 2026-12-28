import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Heart, ArrowRight, Search } from "lucide-react";
import { getMyWishlist, toggleWishlist } from "../api/wishlistAPI";
import Navbar from "../component/home/Navbar";
export default function Wishlist() {
  const [items, setItems] = useState(null),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [query, setQuery] = useState("");
  useEffect(() => {
    getMyWishlist()
      .then((r) => setItems(r.data.filter((w) => w.courseId)))
      .catch(() => setError("Could not load saved courses. Reload to retry."));
  }, []);
  async function remove(id) {
    setBusy(id);
    setError("");
    try {
      const { data } = await toggleWishlist(id, false);
      if (!data.saved)
        setItems((list) => list.filter((w) => w.courseId._id !== id));
    } catch {
      setError("Could not remove course. Please try again.");
    } finally {
      setBusy("");
    }
  }
  const filtered = items?.filter(({ courseId: c }) =>
    [c.title, c.instructor?.name, c.category]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="max-w-6xl mx-auto px-5 pt-28 pb-16">
        <div className="actions justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">My wishlist</h1>
            <p className="mt-1 text-slate-500">
              {items &&
                items.length +
                  " saved " +
                  (items.length === 1 ? "course" : "courses")}
            </p>
          </div>
          <Link to="/ExploreCourses">
            Explore courses <ArrowRight size={17} />
          </Link>
        </div>
        {items?.length > 0 && (
          <label className="flex items-center gap-3 border rounded-xl bg-white px-4 mb-6 max-w-md">
            <Search size={18} />
            <input
              className="w-full py-3"
              type="search"
              aria-label="Search wishlist"
              placeholder="Search saved courses"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        )}
        <p role="alert" className="text-red-700">
          {error}
        </p>
        {!items && !error && "Loading saved courses…"}
        {filtered?.length === 0 && (
          <div className="panel text-center">
            <Heart className="mx-auto mb-3 text-blue-600" />
            <h2>
              {items.length ? "No matching courses" : "Your wishlist is empty"}
            </h2>
            <p>
              {items.length
                ? "Try another title or instructor."
                : "Select Add to wishlist on a course to save it here."}
            </p>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered?.map(({ courseId: c, enrolled }) => {
            const available =
              enrolled || (c.status === "published" && c.chapters.length > 0);
            return (
              <article
                className="flex flex-col rounded-2xl border bg-white overflow-hidden shadow-sm"
                key={c._id}
              >
                <div className="relative">
                  <img
                    src={c.thumbnailUrl || "/assets/edu.png"}
                    className="w-full aspect-video object-cover"
                    alt=""
                  />
                  <button
                    disabled={!!busy}
                    aria-label={"Remove " + c.title + " from wishlist"}
                    title="Remove from wishlist"
                    onClick={() => remove(c._id)}
                    className="absolute top-3 right-3 bg-white shadow-md rounded-full p-3 text-rose-600"
                  >
                    <Heart fill="currentColor" size={18} />
                  </button>
                </div>
                <div className="flex flex-col flex-1 p-5">
                  <span className="badge">{c.category || "General"}</span>
                  <h2 className="font-semibold text-lg my-3 break-words">
                    {c.title}
                  </h2>
                  <p className="text-sm text-slate-500 mb-6">
                    {c.instructor?.name} · {c.chapters.length}{" "}
                    {c.chapters.length === 1 ? "lesson" : "lessons"}
                  </p>
                  <div className="actions mt-auto justify-between">
                    <strong>
                      {c.price ? "₹" + c.price.toLocaleString("en-IN") : "Free"}
                    </strong>
                    {available ? (
                      <Link
                        to={"/course/" + c._id + (enrolled ? "/content" : "")}
                      >
                        {enrolled ? "Continue" : "View course"}
                      </Link>
                    ) : (
                      <span>Unavailable</span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
