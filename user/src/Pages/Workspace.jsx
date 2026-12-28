import { useState, useEffect } from "react";
import { useLocation, useParams } from "react-router-dom";
import api, { session, logout } from "../axiosInstance";
const date = (x) => new Date(x).toLocaleDateString();
function Print({ title, children }) {
  return (
    <main className="tools p-12 text-center max-w-3xl mx-auto">
      <h1>GetSkillz · {title}</h1>
      {children}
      <button onClick={() => window.print()}>Print or save PDF</button>
      <a href="/profile">Back</a>
    </main>
  );
}
export default function Workspace() {
  const { pathname } = useLocation();
  return <Panel key={pathname} path={pathname} />;
}
function Panel({ path }) {
  const { id } = useParams();
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [selected, setSelected] = useState(null);
  const admin = path === "/admin",
    reviews = path.endsWith("/reviews"),
    wishlist = path === "/my-wishlist";
  const url = reviews
    ? "/reviews/" + id
    : wishlist
      ? "/wishlist/my"
      : id
        ? "/workspace/course/" + id
        : "/workspace";
  useEffect(() => {
    Promise.all([
      api.get("/auth/me"),
      api.get(url),
      admin ? api.get("/workspace/admin") : api.get("/workspace/settings"),
      id ? api.get("/course/" + id) : null,
    ])
      .then(([u, d, a, c]) =>
        setData({ user: u.data, info: d.data, extra: a.data, course: c?.data }),
      )
      .catch((e) =>
        setError(e.response?.data?.message || "Unable to load. Please retry."),
      );
  }, [url, admin, id]);
  if (!data)
    return (
      <main className="p-12">
        {error || "Loading…"} <a href="/">Home</a>
      </main>
    );
  const { user, info, extra, course } = data;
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
      location.reload();
    } catch (e) {
      setError(e.response?.data?.message || "Could not save changes.");
      window.scrollTo(0, 0);
    }
  }
  function action(action, id, text) {
    if (confirm("Confirm " + action + "?"))
      send("/workspace/admin", { action, id, text });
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
          if (admin) return action(kind, null, values.text);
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
        {kind === "reminder" && (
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
        <br />
      </Print>
    ) : (
      <Print title="Payment receipt">
        <p>
          {user.name} · {user.email}
        </p>
        <p>
          {selected.courseId?.title} · ₹{selected.amount} · {selected.status}
        </p>
        <p>Refunded ₹{selected.refunded || 0}</p>
        {date(selected.createdAt)} · {selected._id}
        <br />
      </Print>
    );
  return (
    <main className="tools max-w-4xl mx-auto p-6">
      <nav>
        <a href="/">Home</a>
        <a href="/profile">Account</a>
        <a href="/my-courses">Learning</a>
        <a href="/my-wishlist">Wishlist</a>
        {user.role === "admin" && <a href="/admin">Admin</a>}
        {user.role === "instructor" && (
          <a href="/instructor/dashboard">Dashboard</a>
        )}
      </nav>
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
      ) : wishlist ? (
        <>
          <h2>Wishlist</h2>
          {!info.length && "No saved courses."}
          {info.map(
            (w) =>
              w.courseId && (
                <article key={w._id}>
                  <a href={"/course/" + w.courseId._id}>{w.courseId.title}</a>
                  <button
                    onClick={() =>
                      send("/wishlist/toggle", { courseId: w.courseId._id })
                    }
                  >
                    Remove
                  </button>
                </article>
              ),
          )}
        </>
      ) : id ? (
        <>
          <h2>Course community</h2>
          {(owner
            ? ["announcement", "assignment", "question"]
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
                  {s.name} · {s.progress}%
                </p>
              ))}
            </>
          )}
          {info.entries.map((x) => {
            const index = course.chapters.findIndex((c) => c._id === x.chapter);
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
                <p>{x.text}</p>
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
                {x.kind === "assignment" && !owner && form("submission", x._id)}
                {x.kind === "submission" && owner && form("feedback", x._id)}
              </article>
            );
          })}
        </>
      ) : (
        <>
          {admin ? (
            <>
              <h2>Manage accounts</h2>
              {extra.users.map((u) => (
                <article key={u._id}>
                  {u.email} · {u.role}{" "}
                  {u._id !== user._id && (
                    <button
                      onClick={() =>
                        action(u.disabled ? "enable" : "disable", u._id)
                      }
                    >
                      {u.disabled ? "Enable" : "Disable"}
                    </button>
                  )}
                  {u.role === "instructor" && !u.approved && (
                    <button onClick={() => action("approve", u._id)}>
                      Approve
                    </button>
                  )}
                </article>
              ))}
              <h2>Courses</h2>
              {extra.courses.map((c) => (
                <article key={c._id}>
                  {c.title} · {c.status}
                  <button
                    onClick={() =>
                      action(
                        c.status === "archived" ? "publish" : "archive",
                        c._id,
                      )
                    }
                  >
                    {c.status === "archived" ? "Publish" : "Archive"}
                  </button>
                </article>
              ))}
              <h2>Reviews</h2>
              {extra.reviews.map((r) => (
                <article key={r._id}>
                  {r.review}
                  <button onClick={() => action("remove review", r._id)}>
                    Remove
                  </button>
                </article>
              ))}
              <h2>Categories, notices, reports & audit log</h2>
              {form("category")}
              {form("setting")}
              {extra.activity.map((x) => (
                <article key={x._id}>
                  {date(x.createdAt)} · {x.kind} · {x.text}{" "}
                  {x.course && String(x.course)}
                  {x.kind !== "audit" && (
                    <button onClick={() => action("remove", x._id)}>
                      Dismiss
                    </button>
                  )}
                </article>
              ))}
            </>
          ) : (
            <>
              <h2>Profile</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(
                    "/auth/me",
                    Object.fromEntries(new FormData(e.target)),
                    "put",
                  );
                }}
              >
                <input
                  required
                  name="name"
                  aria-label="Name"
                  defaultValue={user.name}
                />
                <input
                  type="password"
                  name="currentPassword"
                  placeholder="Current password"
                />
                <input
                  type="password"
                  name="password"
                  placeholder="New password (optional)"
                  minLength={8}
                />
                <button>Save profile</button>
              </form>
              <h2>Notifications</h2>
              {info.notifications.map((n) => (
                <article key={n._id}>
                  {n.course?.title} · {n.kind} · {n.text}{" "}
                  {n.due && new Date(n.due).toLocaleString()}
                </article>
              ))}
              <h2>Assessment history</h2>
              {info.tests.map((t) => (
                <article key={t._id}>
                  {t.courseId?.title} · {date(t.createdAt)} · {t.score}/
                  {t.questions.length}{" "}
                  {t.passed ? (
                    <button onClick={() => setSelected(t)}>Certificate</button>
                  ) : (
                    "Not passed"
                  )}
                </article>
              ))}
            </>
          )}
          <h2>
            Payments · ₹
            {info.payments
              .reduce((a, p) => a + p.amount - (p.refunded || 0), 0)
              .toFixed(2)}{" "}
            net
          </h2>
          {info.payments.map((p) => (
            <article key={p._id}>
              {date(p.createdAt)} · {p.courseId?.title} · ₹{p.amount} ·{" "}
              {p.status}{" "}
              {user._id === p.studentId && (
                <button onClick={() => setSelected(p)}>Receipt</button>
              )}
              {user._id === p.studentId && p.invoiceId && (
                <button
                  onClick={() =>
                    api
                      .get("/payments/invoice/" + p._id)
                      .then((r) => location.assign(r.data.url))
                      .catch(() => alert("Invoice not ready yet"))
                  }
                >
                  Download invoice
                </button>
              )}
              {admin && p.status === "succeeded" && (
                <button onClick={() => action("refund", p._id)}>Refund</button>
              )}
            </article>
          ))}
        </>
      )}
    </main>
  );
}
