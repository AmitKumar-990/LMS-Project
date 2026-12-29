import Swal from "sweetalert2";
import Payments from "../component/Payments";
import Admin from "./Admin";
import { inr } from "../money";
import Navbar from "../component/home/Navbar";
import Profile from "./Profile";
import { useState, useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import api, { session, logout } from "../axiosInstance";
const date = (x) => new Date(x).toLocaleDateString();
function Print({ title, children }) {
  return (
    <main className="tools p-12 text-center max-w-3xl mx-auto break-all">
      <h1>GetSkillz · {title}</h1>
      {children}
      <button onClick={() => window.print()}>Print or save PDF</button>
      <a href="/profile">Back</a>
    </main>
  );
}
export default function Workspace() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (sessionStorage.getItem("lms-saved")) {
      sessionStorage.removeItem("lms-saved");
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "success",
        title: "Changes saved",
        timer: 2200,
        showConfirmButton: false,
      });
    }
  }, []);
  return <Panel key={pathname} path={pathname} />;
}
function Panel({ path }) {
  const { id } = useParams();
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [selected, setSelected] = useState(null);
  const admin = path === "/admin",
    reviews = path.endsWith("/reviews");
  const url = reviews
    ? "/reviews/" + id
    : id
      ? "/workspace/course/" + id
      : "/workspace";
  useEffect(() => {
    Promise.all([
      api.get("/auth/me"),
      api.get(url),
      admin ? Promise.resolve({ data: null }) : api.get("/workspace/settings"),
      id ? api.get("/course/" + id) : null,
    ])
      .then(([u, d, a, c]) =>
        setData({ user: u.data, info: d.data, extra: a.data, course: c?.data }),
      )
      .catch((e) =>
        setError(e.response?.data?.message || "Unable to load. Please retry."),
      );
  }, [url, admin, id]);
  const { hash } = useLocation();
  useEffect(() => {
    if (data && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [data, hash]);
  if (!data)
    return (
      <main className="p-12">
        {error || "Loading…"} <a href="/">Home</a>
      </main>
    );
  const { user, info, extra, course } = data;
  if (admin && user.role !== "admin")
    return (
      <main className="p-12">
        Administrator access required. <a href="/profile">Profile</a>
      </main>
    );
  const owner = course?.instructor?._id === user._id;
  async function send(endpoint, body, method = "post") {
    try {
      const result = await api[method](endpoint, body);
      if (method === "put") {
        if (body.password) {
          logout();
          location.replace("/login");
          return;
        }
        session(localStorage.getItem("token"), result.data);
      }
      sessionStorage.setItem("lms-saved", "1");
      location.reload();
    } catch (e) {
      setError(e.response?.data?.message || "Could not save changes.");
      window.scrollTo(0, 0);
    }
  }
  function form(kind, parent) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          if (kind === "question")
            values.text = JSON.stringify({
              question: values.text,
              options: [values.a, values.b, values.c, values.d],
              correctAnswer: Number(values.correct),
            });
          if (kind === "review")
            return send("/reviews/add", {
              courseId: id,
              rating: Number(values.rating),
              review: values.text,
            });

          if (values.due) values.due = new Date(values.due).toISOString();
          send(url, { kind, parent, ...values });
        }}
      >
        {kind === "review" && (
          <select name="rating" aria-label="Stars">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        )}
        <input
          required
          name="text"
          aria-label={kind}
          placeholder={kind === "setting" ? "Platform notice" : kind + " text"}
        />
        {kind === "question" && (
          <>
            {["a", "b", "c", "d"].map((k) => (
              <input required key={k} name={k} placeholder={"Option " + k} />
            ))}
            <label>
              Correct answer
              <select name="correct">
                {["a", "b", "c", "d"].map((k, i) => (
                  <option key={k} value={i}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {(kind === "reminder" || kind === "live") && (
          <input
            required
            type="datetime-local"
            name="due"
            aria-label="Reminder time"
          />
        )}
        <button>Add {kind}</button>
      </form>
    );
  }
  if (selected)
    return selected.passed ? (
      <Print title="Certificate of completion">
        <h1>{user.name}</h1>Successfully completed{" "}
        <h2>{selected.courseId?.title}</h2>
        {date(selected.submittedAt)} · {selected._id}
        {selected.certificate && (
          <p>
            <a href={"/verify/" + selected.certificate}>
              {location.origin}/verify/{selected.certificate}
            </a>
          </p>
        )}
        <br />
      </Print>
    ) : (
      <Print title="Payment receipt">
        <p>
          {user.name} · {user.email}
        </p>
        <p>
          {selected.courseId?.title || "Course unavailable"} ·{" "}
          {inr(selected.amount)} · {selected.status}
        </p>
        <p>
          Refunded {inr(selected.refunded || 0)}
          {selected.estimated && " · Estimated from legacy record"}
        </p>
        {date(selected.createdAt)} · {selected._id}
        <br />
      </Print>
    );
  if (path === "/transactions")
    return (
      <>
        <Navbar />
        <main className="pt-24 px-4 mx-auto max-w-5xl">
          <a href="/profile">My profile</a>
          <h1 className="font-bold text-2xl my-4">Transactions and invoices</h1>
          <Payments
            payments={info.payments}
            user={user}
            setSelected={setSelected}
          />
        </main>
      </>
    );
  if (admin) return <Admin {...data} error={error} send={send} />;
  if (!id)
    return (
      <Profile {...data} send={send} setSelected={setSelected} error={error} />
    );
  return (
    <>
      <Navbar />
      <main className="tools community max-w-4xl mx-auto px-4 pt-24 pb-10">
        {" "}
        <p role="alert" className="text-red-700">
          {error}
        </p>
        {!admin &&
          extra
            .filter((x) => x.kind === "setting")
            .map((x) => <p key={x._id}>{x.text}</p>)}
        <h1>{course?.title || user.name}</h1>
        {reviews ? (
          <>
            <h2>Course reviews</h2>
            {form("review")}
            {info.map((r) => (
              <article key={r._id}>
                {r.studentId?.name} · {r.rating}/5 · {r.review}
              </article>
            ))}
          </>
        ) : id ? (
          <>
            <h2>Course community</h2>
            {(owner
              ? ["announcement", "live", "assignment", "question"]
              : ["reminder", "report"]
            ).map((k) => (
              <div key={k}>{form(k)}</div>
            ))}
            {form("discussion")}
            {owner && (
              <>
                <h2>Student progress</h2>
                {info.students.map((s, i) => (
                  <p key={i}>
                    {s.name} · {s.progress}% · Joined {date(s.joined)} · Last
                    study {s.lastActive || "—"} ·{" "}
                    {s.assessment == null
                      ? "No assessment"
                      : s.assessment
                        ? "Passed"
                        : "Retry needed"}
                  </p>
                ))}
              </>
            )}
            {info.entries.map((x) => {
              const index = course.chapters.findIndex(
                (c) => c._id === x.chapter,
              );
              return (
                <article key={x._id}>
                  <b>
                    {x.kind} · {x.author?.name}
                  </b>{" "}
                  · {date(x.createdAt)}
                  {x.parent && (
                    <p>
                      Reply to{" "}
                      {info.entries.find((e) => e._id === x.parent)?.text}
                    </p>
                  )}
                  {x.kind === "live" ? (
                    <a href={x.text} target="_blank" rel="noreferrer">
                      Join class · {new Date(x.due).toLocaleString()}
                    </a>
                  ) : (
                    <p>{x.text}</p>
                  )}
                  {index >= 0 && (
                    <a
                      href={
                        "/course/" +
                        id +
                        "/content?chapter=" +
                        index +
                        "&at=" +
                        x.position
                      }
                    >
                      Resume at {x.position}s
                    </a>
                  )}
                  {x.kind === "assignment" &&
                    !owner &&
                    form("submission", x._id)}
                  {x.kind === "submission" && owner && form("feedback", x._id)}
                </article>
              );
            })}
          </>
        ) : null}
      </main>
    </>
  );
}
