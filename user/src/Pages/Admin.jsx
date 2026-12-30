import CourseReview from "../component/CourseReview";
import InstructorReviews from "../component/InstructorReviews";
import api from "../axiosInstance";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../component/home/Navbar";
import Payments from "../component/Payments";
import { inr } from "../money";
const tabs = [
  "Accounts",
  "Applications",
  "Courses",
  "Reviews",
  "Publishing",
  "Activity",
  "Payments",
];
function Row({ title, detail, children }) {
  return (
    <div className="admin-row">
      <div>
        <b>{title}</b>
        <small>{detail}</small>
      </div>
      <div className="row-buttons">{children}</div>
    </div>
  );
}
export default function Admin({ user, info, error, send }) {
  const [params, setParams] = useSearchParams();
  const tab =
    tabs.find((t) => t.toLowerCase() === params.get("view")) || tabs[0];
  const [collapsed, collapse] = useState(false);
  const [query, setQuery] = useState("");
  function act(action, id, label) {
    if (confirm(label + "?")) send("/workspace/admin", { action, id });
  }
  function entry(kind, label, button) {
    return (
      <form
        className="publish-entry"
        onSubmit={(e) => {
          e.preventDefault();
          const text = new FormData(e.currentTarget).get("text").trim();
          if (text) send("/workspace/admin", { action: kind, text });
        }}
      >
        <label>
          {label}
          <input
            required
            name="text"
            placeholder={
              kind === "category"
                ? "e.g. Web development"
                : "Message for all users"
            }
          />
        </label>
        <button>{button}</button>
      </form>
    );
  }

  const [pending, setPending] = useState(false);
  const [version, reload] = useState(0);
  const [page, turn] = useState(1);
  const [result, replace] = useState(null);
  useEffect(() => {
    if (tab === "Payments" || tab === "Applications") return;
    let active = true;
    const timer = setTimeout(
      () =>
        api
          .get("/workspace/admin", {
            params: {
              view: tab.toLowerCase(),
              q: query,
              page,
              pending: pending ? 1 : 0,
            },
          })
          .then((r) => {
            if (active) replace(r.data);
          })
          .catch(() => {
            if (active) replace(false);
          }),
      150,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, tab, query, pending, version]);
  const rows = result?.rows || [];
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="admin-page">
        <button
          className="hidden lg:block text-blue-700"
          aria-controls="admin-sections"
          aria-expanded={!collapsed}
          onClick={() => collapse(!collapsed)}
        >
          {collapsed ? "Show" : "Hide"} sections
        </button>
        <h1>Administration</h1>
        <p className="text-slate-600">
          Manage accounts, learning content and platform sales.
        </p>
        <nav
          id="admin-sections"
          className={collapsed ? "folded" : ""}
          aria-label="Admin sections"
        >
          {tabs.map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                replace(null);
                turn(1);
                setQuery("");
                setParams({ view: t.toLowerCase() });
              }}
            >
              {t}
            </button>
          ))}
        </nav>
        <p role="alert" className="text-red-700">
          {error}
        </p>
        {tab === "Applications" ? (
          <InstructorReviews />
        ) : tab === "Payments" ? (
          <Payments
            user={user}
            payments={info.payments}
            refund={(p) =>
              act(
                "refund",
                p._id,
                p.cartSize
                  ? "Refund ALL " + p.cartSize + " courses in this order"
                  : "Refund the remaining balance for " +
                      (p.courseId?.title || "unavailable course") +
                      " (" +
                      inr(p.netPaise / 100) +
                      ")" +
                      (p.estimated
                        ? " after verifying the amount in Stripe"
                        : ""),
              )
            }
          />
        ) : (
          <section className="panel" key={tab}>
            <div className="admin-heading">
              <h2>
                {tab} <span className="badge">{result?.total ?? "…"}</span>
              </h2>
              <input
                type="search"
                aria-label={"Search " + tab}
                placeholder={"Search " + tab.toLowerCase()}
                value={query}
                onChange={(e) => {
                  turn(1);
                  replace(null);
                  setQuery(e.target.value);
                }}
              />
            </div>
            {tab === "Courses" && (
              <div className="row-buttons">
                <button
                  onClick={() => {
                    turn(1);
                    replace(null);
                    setPending(!pending);
                  }}
                >
                  {pending ? "Show all courses" : "Show pending only"}
                </button>
                <button onClick={() => reload((v) => v + 1)}>Refresh</button>
              </div>
            )}
            {tab === "Publishing" && (
              <div className="publish-grid">
                {entry("category", "Course category", "Add category")}
                {entry("setting", "Platform notice", "Post notice")}
              </div>
            )}
            {result === null ? (
              <p role="status">Loading…</p>
            ) : result === false ? (
              <p role="alert">Unable to load this section.</p>
            ) : (
              !rows.length && (
                <p className="py-8 text-center">
                  {query ? "No matching results." : "No entries yet."}
                </p>
              )
            )}
            {rows.map((x) => {
              if (tab === "Accounts")
                return (
                  <Row key={x._id} title={x.name || x.email} detail={x.email}>
                    <span className="badge capitalize">{x.role}</span>
                    {x._id === user._id ? (
                      <small>Your account</small>
                    ) : (
                      <>
                        <button
                          className={x.disabled ? "" : "danger"}
                          onClick={() =>
                            act(
                              x.disabled ? "enable" : "disable",
                              x._id,
                              (x.disabled ? "Enable " : "Disable ") + x.email,
                            )
                          }
                        >
                          {x.disabled ? "Enable" : "Disable"}
                        </button>
                      </>
                    )}
                  </Row>
                );
              if (tab === "Courses") {
                return (
                  <div key={x._id + version}>
                    <Row title={x.title} detail={x.category}>
                      <span className="badge capitalize">
                        {x.status || "published"}
                      </span>
                      {x.liveStatus === "published" && (
                        <span>Previous version live</span>
                      )}
                      {(x.status === "published" ||
                        x.liveStatus === "published" ||
                        !x.status) && (
                        <button
                          className="danger"
                          onClick={() =>
                            act(
                              "archive",
                              x._id,
                              "Archive and discard pending changes for " +
                                x.title,
                            )
                          }
                        >
                          Archive
                        </button>
                      )}
                    </Row>
                    {x.status === "pending" && (
                      <CourseReview
                        id={x._id}
                        refresh={() => reload((v) => v + 1)}
                      />
                    )}
                  </div>
                );
              }
              if (tab === "Reviews")
                return (
                  <Row key={x._id} title={x.review} detail={x.rating + " / 5"}>
                    <button
                      className="danger"
                      onClick={() =>
                        act("remove review", x._id, "Remove review")
                      }
                    >
                      Remove
                    </button>
                  </Row>
                );
              return (
                <Row
                  key={x._id}
                  title={x.text}
                  detail={[
                    x.kind,
                    new Date(x.createdAt).toLocaleString("en-IN"),
                    x.course,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {x.kind !== "audit" && (
                    <button
                      onClick={() => act("remove", x._id, "Dismiss " + x.kind)}
                    >
                      Dismiss
                    </button>
                  )}
                </Row>
              );
            })}
            {(page > 1 || result?.total > 25) && (
              <div className="actions mt-4">
                <button
                  disabled={page === 1}
                  onClick={() => {
                    replace(null);
                    turn(page - 1);
                  }}
                >
                  Previous
                </button>
                <span>Page {page}</span>
                <button
                  disabled={!result || page * 25 >= result.total}
                  onClick={() => {
                    replace(null);
                    turn(page + 1);
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
