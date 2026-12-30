import { useState } from "react";
import api from "../axiosInstance";
import { inr } from "../money";

export default function CourseReview({ id, refresh }) {
  const [course, setCourse] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function review(action) {
    const text =
      action === "reject course"
        ? prompt("What should the instructor change?")?.trim()
        : undefined;
    if (action === "reject course" && !text) return;
    if (
      action === "publish" &&
      !confirm("Publish this version for all students?")
    )
      return;
    setBusy(true);
    setError("");
    try {
      if (!action) {
        const { data } = await api.get("/course/" + id + "?review=1");
        if (data.status !== "pending" || !data.reviewToken)
          throw new Error("This submission is no longer pending.");
        setCourse(data);
      } else {
        await api.post("/workspace/admin", {
          action,
          id,
          token: course.reviewToken,
          text,
        });
        setCourse(null);
        refresh();
      }
    } catch (e) {
      setError(e.response?.data?.message || e.message);
      if (e.response?.status === 409) setCourse(null);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="py-3 min-w-0 [overflow-wrap:anywhere]">
      <button
        disabled={busy}
        onClick={() => (course ? setCourse(null) : review())}
      >
        {course ? "Close review" : "Review submission"}
      </button>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {course && (
        <div className="mt-4 rounded-xl border border-slate-200 p-4 space-y-3">
          <h3 className="font-semibold text-xl">{course.title}</h3>
          <p>
            {course.instructor?.name} · {inr(course.price)} · {course.category}{" "}
            · {course.difficulty} · {course.language}
          </p>
          {course.thumbnailUrl && (
            <img
              className="max-w-full w-56 rounded-lg"
              src={course.thumbnailUrl}
              alt="Submitted thumbnail"
            />
          )}
          <p>{course.description}</p>
          <p>{course.objectives}</p>
          <p>{course.prerequisites}</p>
          {course.promoUrl && <p>Promo URL · {course.promoUrl}</p>}
          <p>
            Pass mark {course.passMark}% · {course.minutes} minutes
          </p>
          {course.chapters.map((c, i) => (
            <details key={c._id} className="border-t py-3">
              <summary className="cursor-pointer font-semibold">
                {i + 1}. {c.title} {c.preview && "· Free preview"}
              </summary>
              <p>{c.section}</p>
              <p className="whitespace-pre-wrap">{c.description}</p>
              {c.videoUrl && (
                <video
                  controls
                  preload="none"
                  className="w-full max-w-xl"
                  src={c.videoUrl}
                />
              )}
              {c.pdfUrl && (
                <a
                  className="underline"
                  href={c.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open PDF
                </a>
              )}
              <p className="whitespace-pre-wrap">{c.transcript}</p>
            </details>
          ))}
          {!course.chapters.length && (
            <p>Waiting for the first chapter before approval.</p>
          )}
          <div className="row-buttons">
            <button
              disabled={busy || !course.chapters.length}
              onClick={() => review("publish")}
            >
              Approve and publish
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() => review("reject course")}
            >
              Request changes
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
