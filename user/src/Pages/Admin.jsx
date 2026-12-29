import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Navbar from "../component/home/Navbar";
import Payments from "../component/Payments";
import { inr } from "../money";
const tabs = [
  "Accounts",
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
export default function Admin({ user, extra, info, error, send }) {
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
  const lists = {
    Accounts: extra.users,
    Courses: extra.courses,
    Reviews: extra.reviews,
    Publishing: extra.activity.filter((x) =>
      ["category", "setting"].includes(x.kind),
    ),
    Activity: extra.activity.filter((x) =>
      ["report", "audit"].includes(x.kind),
    ),
  };
  const rows = lists[tab]?.filter((x) =>
    [
      x.name,
      x.email,
      x.title,
      x.role,
      x.review,
      x.kind,
      x.text,
      x.category,
      x.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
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
        {tab === "Payments" ? (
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
                {tab} <span className="badge">{rows.length}</span>
              </h2>
              <input
                type="search"
                aria-label={"Search " + tab}
                placeholder={"Search " + tab.toLowerCase()}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {tab === "Publishing" && (
              <div className="publish-grid">
                {entry("category", "Course category", "Add category")}
                {entry("setting", "Platform notice", "Post notice")}
              </div>
            )}
            {!rows.length && (
              <p className="py-8 text-center">
                {query ? "No matching results." : "No entries yet."}
              </p>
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
                        {x.role === "instructor" && !x.approved && (
                          <button
                            onClick={() =>
                              act("approve", x._id, "Approve " + x.email)
                            }
                          >
                            Approve
                          </button>
                        )}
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
                const archive = x.status === "published";
                return (
                  <Row key={x._id} title={x.title} detail={x.category}>
                    <span className="badge capitalize">{x.status}</span>
                    <button
                      className={archive ? "danger" : ""}
                      onClick={() =>
                        act(
                          archive ? "archive" : "publish",
                          x._id,
                          (archive ? "Archive " : "Publish ") + x.title,
                        )
                      }
                    >
                      {archive ? "Archive" : "Publish"}
                    </button>
                  </Row>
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
          </section>
        )}
      </main>
    </div>
  );
}
