import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import Navbar from "../component/home/Navbar";
import { getCourseById } from "../api/courseAPI";
import api from "../axiosInstance";

export default function CoursePlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { search } = useLocation();

  const params = new URLSearchParams(search);

  const [answer, setAnswer] = useState("");
  const [course, setCourse] = useState(null);
  const [saved, setSaved] = useState({});
  const [error, setError] = useState("");
  const last = useRef(-1);
  const [progress, setProgress] = useState(0);

  const videoRef = useRef(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  const changeSpeed = (speed) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      setPlaybackSpeed(speed);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getCourseById(id), api.get("/enrollments/progress/" + id)])
      .then(([c, p]) => {
        if (active) {
          setCourse(c.data);
          setSaved(p.data);
          setProgress(p.data.progress);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load course. Check your enrollment.");
      });
    return () => {
      active = false;
    };
  }, [id]);
  if (!course) return <p className="p-16">{error || "Loading course…"}</p>;
  const chapters = course.chapters;
  const chapterIndex = params.has("chapter")
    ? Number(params.get("chapter"))
    : Math.max(
        0,
        chapters.findIndex((c) => c._id === saved.lastChapter),
      );
  const currentChapter = chapters[chapterIndex];
  if (!currentChapter) return <p className="p-16">Lesson unavailable.</p>;
  async function save(complete = false) {
    const position = complete
      ? 0
      : Math.floor(videoRef.current?.currentTime || 0);
    try {
      const { data } = await api.put("/enrollments/progress/" + id, {
        chapter: currentChapter._id,
        position,
        complete,
      });
      if (complete) setProgress(data.progress);
      setSaved((old) => ({
        ...old,
        award: data.award || old.award,
        positions: { ...old.positions, [currentChapter._id]: position },
      }));
      setError("");
    } catch {
      setError("Progress could not be saved. Please retry.");
    }
  }
  const handleMarkCompleted = () => save(true);
  async function annotate(kind) {
    const text = prompt(kind === "bookmark" ? "Bookmark label" : "Lesson note");
    if (text)
      try {
        await api.post("/workspace/course/" + id, {
          kind,
          text,
          chapter: currentChapter._id,
          position: Math.floor(videoRef.current?.currentTime || 0),
        });
        setError("Saved in course community.");
      } catch {
        setError("Could not save.");
      }
  }
  return (
    <>
      <Navbar />

      <div className="pt-24 min-h-screen bg-gray-100 flex flex-col md:flex-row">
        <div className="flex-1 px-3 sm:px-6 pb-10">
          {import.meta.env.VITE_ENABLE_TUTOR === "true" && (
            <details className="tools mb-3">
              <summary>Ask the AI tutor</summary>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAnswer("Thinking…");
                  try {
                    setAnswer(
                      (
                        await api.post("/learning/ask/" + id, {
                          question: e.target.question.value,
                        })
                      ).data.answer,
                    );
                  } catch (err) {
                    setAnswer(
                      err.response?.data?.message ||
                        "Tutor unavailable. Try again later.",
                    );
                  }
                }}
              >
                <input
                  required
                  name="question"
                  aria-label="Question"
                  placeholder="Ask about a lesson"
                  maxLength={600}
                />
                <button>Ask</button>
              </form>
              <p role="status">{answer}</p>
            </details>
          )}
          <div
            className="relative w-full overflow-hidden rounded-xl shadow-lg"
            style={{ paddingTop: "50.25%" }}
          >
            {currentChapter.videoUrl ? (
              <video
                playsInline
                preload="metadata"
                key={currentChapter._id}
                ref={videoRef}
                onLoadedMetadata={(e) => {
                  e.target.currentTime = Number(
                    params.get("at") ??
                      saved.positions?.[currentChapter._id] ??
                      0,
                  );
                  e.target.playbackRate = playbackSpeed;
                }}
                onTimeUpdate={(e) => {
                  const t = Math.floor(e.target.currentTime);
                  if (t && t % 10 === 0 && last.current !== t) {
                    last.current = t;
                    save();
                  }
                }}
                onPause={(e) => {
                  if (!e.target.ended) save();
                }}
                src={currentChapter.videoUrl}
                controls
                className="absolute top-0 left-0 w-full h-full object-contain rounded-xl"
                onEnded={handleMarkCompleted}
              />
            ) : (
              <div className="absolute top-0 left-0 w-full h-full flex items-center justify-center bg-gray-200 rounded-xl text-gray-700">
                No video uploaded for this chapter
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 items-center">
            <span className="font-medium text-gray-700">Speed:</span>

            {[1, 1.25, 1.5, 2].map((speed) => (
              <button
                key={speed}
                onClick={() => changeSpeed(speed)}
                className={`px-4 py-1 rounded-lg border transition 
                  ${
                    playbackSpeed === speed
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
                  }`}
              >
                {speed}x
              </button>
            ))}
          </div>

          <div className="mt-8">
            <span className="text-sm font-medium text-gray-700">
              Course Progress ({progress}%)
            </span>

            <div className="w-full bg-gray-300 h-4 rounded-full mt-2">
              <div
                className="h-4 bg-green-500 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="tools my-4">
            <button onClick={handleMarkCompleted}>Mark complete</button>{" "}
            <button onClick={() => annotate("note")}>Add note</button>{" "}
            <button onClick={() => annotate("bookmark")}>Bookmark</button>{" "}
            <a href={"/course/" + id + "/community"}>Community & assignments</a>
            <p role="status">{error}</p>
          </div>
          {progress === 100 && (
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {saved.award?.code && (
                <a
                  className="rounded-lg bg-blue-700 text-white px-6 py-3 font-semibold"
                  href={"/verify/" + saved.award.code}
                >
                  View certificate
                </a>
              )}
              <button
                onClick={() => navigate(`/course/${id}/start-test`)}
                className="px-6 py-3 bg-purple-600 text-white rounded-lg shadow hover:bg-purple-700 transition text-lg font-semibold"
              >
                Start Final assessment
              </button>

              <p className="text-sm text-gray-500 mt-2">
                Your course is complete. Take the optional assessment to check
                your knowledge.
              </p>
            </div>
          )}

          <h1 className="text-3xl font-bold mt-6 text-gray-900">
            Course Description
          </h1>
          <p className="mt-2 text-gray-600 leading-relaxed">
            {course.description}
          </p>

          <h1 className="text-2xl font-bold mt-6 text-gray-900">
            {currentChapter.title}
          </h1>

          <p className="mt-2 text-gray-600 leading-relaxed">
            {currentChapter.description}
          </p>

          {currentChapter.pdfUrl && (
            <div className="mt-5 bg-white p-4 rounded-lg shadow flex flex-wrap gap-3 items-center justify-between border">
              <div>
                <h3 className="font-semibold text-gray-800">PDF Resource</h3>
                <p className="text-sm text-gray-500">Download study material</p>
              </div>

              <a
                href={currentChapter.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Download
              </a>
            </div>
          )}

          <div className="flex flex-wrap gap-2 justify-between mt-8">
            {chapterIndex > 0 ? (
              <button
                onClick={() =>
                  navigate(`/course/${id}/content?chapter=${chapterIndex - 1}`)
                }
                className="px-5 py-3 bg-gray-300 rounded-lg hover:bg-gray-400 transition"
              >
                ← Previous
              </button>
            ) : (
              <div />
            )}

            {chapterIndex < chapters.length - 1 && (
              <button
                onClick={() =>
                  navigate(`/course/${id}/content?chapter=${chapterIndex + 1}`)
                }
                className="px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Next →
              </button>
            )}
          </div>
        </div>

        <div className="w-full md:w-80 bg-white border-l shadow-inner p-5 md:overflow-y-auto md:sticky md:top-20 md:h-[calc(100dvh-80px)]">
          <h2 className="text-xl font-semibold mb-4">Course Content</h2>

          <div className="space-y-2">
            {chapters.map((ch, i) => (
              <div
                key={ch._id}
                onClick={() => navigate(`/course/${id}/content?chapter=${i}`)}
                className={`p-4 rounded-lg cursor-pointer transition border 
                  ${
                    i === chapterIndex
                      ? "bg-blue-100 border-blue-600"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
              >
                <div className="font-semibold">
                  {ch.section} {ch.title}
                </div>
                <div className="text-sm text-gray-600 line-clamp-2">
                  {ch.description}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
