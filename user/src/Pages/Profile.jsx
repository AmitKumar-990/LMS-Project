import { Application } from "../component/Verification";
import { Camera } from "lucide-react";
import Billing from "../component/Billing";
import { createElement } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  LockKeyhole,
  Bell,
  GraduationCap,
  Wallet,
  Heart,
} from "lucide-react";
import Navbar from "../component/home/Navbar";
import InstructorSidebar from "../component/InstructorSidebar";
import InstructorTopbar from "../component/InstructorTopbar";
import Payments from "../component/Payments";
const date = (x) =>
  new Date(x).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export default function Profile({
  user,
  info,
  extra,
  send,
  setSelected,
  error,
}) {
  const teacher = user.role === "instructor";
  const name = user.name || user.email;
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.password && data.password !== data.confirm) {
      alert("The passwords do not match.");
      return;
    }
    delete data.confirm;
    send("/auth/me", data, "put");
  }
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {teacher ? <InstructorSidebar /> : <Navbar />}
      <div className={teacher ? "md:ml-64" : "pt-16"}>
        {teacher && <InstructorTopbar user={user} />}
        <main className="mx-auto max-w-6xl px-4 py-8 lg:p-10">
          <div className="actions justify-between mb-6">
            <h1 className="font-bold text-3xl">My profile</h1>
            <div className="actions">
              {teacher && <Link to="/instructor/dashboard">Dashboard</Link>}
              {user.role === "admin" && <Link to="/admin">Administration</Link>}
              <Link to="/my-wishlist">
                <Heart size={17} /> Wishlist
              </Link>
            </div>
          </div>
          <p role="alert" className="text-red-700">
            {error}
          </p>
          {user.role === "student" && <Application user={user} />}
          {extra
            .filter((x) => x.kind === "setting")
            .map((x) => (
              <p className="panel mb-4" key={x._id}>
                {x.text}
              </p>
            ))}
          <div className="grid lg:grid-cols-[16rem_minmax(0,1fr)] gap-6 items-start">
            <aside className="panel lg:sticky lg:top-24">
              <div className="flex flex-col items-center text-center gap-2">
                <div className="rounded-full bg-blue-100 text-blue-700 w-16 h-16 grid place-items-center font-bold text-xl">
                  {user.avatar ? (
                    <img alt="" className="rounded-full" src={user.avatar} />
                  ) : (
                    initials
                  )}
                </div>
                <h2 className="[overflow-wrap:anywhere]">{name}</h2>
                <p className="text-slate-500 text-sm break-all">{user.email}</p>
                <span className="badge capitalize">{user.role}</span>
                <label className="mt-2 inline-flex items-center gap-2 cursor-pointer rounded-lg border border-blue-200 text-blue-700 text-sm font-medium px-4 py-2 focus-within:ring-2 hover:bg-blue-50">
                  <Camera size={16} />
                  {user.avatar ? "Change photo" : "Upload photo"}
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      try {
                        if (file.size > 5000000) throw Error();
                        const img = await createImageBitmap(file);
                        const canvas = document.createElement("canvas");
                        canvas.width = canvas.height = 160;
                        const s = Math.min(img.width, img.height);
                        canvas
                          .getContext("2d")
                          .drawImage(
                            img,
                            (img.width - s) / 2,
                            (img.height - s) / 2,
                            s,
                            s,
                            0,
                            0,
                            160,
                            160,
                          );
                        img.close();
                        send(
                          "/auth/me",
                          { avatar: canvas.toDataURL("image/jpeg", 0.8) },
                          "put",
                        );
                      } catch {
                        alert("Choose an image under 5 MB");
                      }
                    }}
                  />
                </label>
              </div>
              <nav className="grid gap-2 border-t mt-5 pt-4">
                {[
                  [UserRound, "Personal details", "details"],
                  [LockKeyhole, "Security", "security"],
                  [Bell, "Notifications", "notifications"],
                  [GraduationCap, "Certificates", "certificates"],
                  [GraduationCap, "Assessments", "assessments"],
                  [Wallet, teacher ? "Sales" : "Payments", "payments"],
                ].map(([Icon, title, key]) => (
                  <a
                    key={key}
                    className="flex gap-3 items-center text-sm text-slate-600 hover:text-blue-700 py-2"
                    href={"#" + key}
                  >
                    {createElement(Icon, { size: 17 })}
                    {title}
                  </a>
                ))}
              </nav>
            </aside>
            <div className="space-y-5 min-w-0">
              <section className="panel" id="details">
                <h2>Personal details</h2>
                <form className="fields" onSubmit={save}>
                  <label>
                    Full name
                    <input
                      required
                      name="name"
                      defaultValue={user.name}
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    Email address
                    <input disabled value={user.email} />
                  </label>
                  <button>Save profile</button>
                </form>
              </section>
              <section className="panel" id="security">
                <h2>Security</h2>
                <form onSubmit={save} className="fields">
                  <label className="wide">
                    Current password
                    <input
                      required
                      name="currentPassword"
                      type="password"
                      autoComplete="current-password"
                    />
                  </label>
                  <label>
                    New password
                    <input
                      name="password"
                      required
                      minLength={8}
                      type="password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                    />
                  </label>
                  <label>
                    Confirm password
                    <input
                      name="confirm"
                      required
                      type="password"
                      autoComplete="new-password"
                    />
                  </label>
                  <button>Change password</button>
                </form>
              </section>
              <section className="panel" id="notifications">
                <h2>Notifications</h2>
                {!info.notifications.length && (
                  <p>No announcements or reminders yet.</p>
                )}
                {info.notifications.map((n) => (
                  <article key={n._id}>
                    <div>
                      <b>{n.course?.title}</b>
                      {n.kind === "live" ? (
                        <a target="_blank" rel="noreferrer" href={n.text}>
                          Join class · {new Date(n.due).toLocaleString()}
                        </a>
                      ) : (
                        <p>{n.text}</p>
                      )}
                    </div>
                    <small>{date(n.due || n.createdAt)}</small>
                  </article>
                ))}
              </section>
              <section className="panel" id="certificates">
                <h2>Course certificates</h2>
                {info.certificates?.length ? (
                  info.certificates.map((x) => (
                    <article key={x.code}>
                      <div>
                        <b>{x.title}</b>
                        <p>
                          Completed{" "}
                          {new Date(x.issued).toLocaleDateString("en-IN", {
                            dateStyle: "long",
                            timeZone: "Asia/Kolkata",
                          })}
                        </p>
                      </div>
                      <a
                        className="text-blue-700 font-semibold"
                        href={"/verify/" + x.code}
                      >
                        View certificate →
                      </a>
                    </article>
                  ))
                ) : (
                  <p>Complete all lessons in a course to earn a certificate.</p>
                )}
              </section>
              <section className="panel" id="assessments">
                <h2>Assessment history</h2>
                {!info.tests.length && (
                  <p>Completed assessments will appear here.</p>
                )}
                {info.tests.map((t) => (
                  <article key={t._id}>
                    <div>
                      <b>{t.courseId?.title}</b>
                      <p>
                        {date(t.createdAt)} · {t.score}/{t.questions.length}
                      </p>
                    </div>
                    {t.passed ? "Passed" : "Not passed"}
                  </article>
                ))}
              </section>
              <Billing />
              <Link className="text-blue-700" to="/transactions">
                Transactions and invoices →
              </Link>
              <Payments
                user={user}
                payments={info.payments}
                setSelected={setSelected}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
