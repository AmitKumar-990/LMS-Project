import {
  ShoppingCart,
  ArrowRight,
  Trash2,
  LockKeyhole,
  BookOpen,
} from "lucide-react";
import { useEffect, useState } from "react";
import api from "../axiosInstance";
import Navbar from "../component/home/Navbar";
import { cartKey, items } from "../cart";
import { inr } from "../money";
export default function Cart() {
  const [rows, set] = useState(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  useEffect(() => {
    Promise.all(
      items().map((id) =>
        api
          .get("/course/" + id)
          .then((r) => r.data)
          .catch(() => ({ _id: id, title: "Unavailable" })),
      ),
    ).then(set);
  }, []);
  async function pay() {
    wait(true);
    try {
      const ids = rows.map((r) => r._id);
      const { data } = await api.post(
        "/payments/create-checkout-session",
        ids.length === 1 ? { courseId: ids[0] } : { courseIds: ids },
      );
      location.assign(data.url);
    } catch (e) {
      fail(e.response?.data?.message || "Checkout unavailable");
      wait(false);
    }
  }
  const total =
    rows?.reduce((sum, c) => sum + Math.round((c.price || 0) * 100), 0) / 100;
  const blocked = rows?.some((c) => !c.price || c.status !== "published");
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 px-4 pt-24 pb-16 sm:px-8 sm:pt-28">
        <div className="max-w-6xl mx-auto">
          <header className="flex flex-wrap gap-3 items-center justify-between mb-7">
            <h1 className="font-bold text-3xl tracking-tight">Shopping cart</h1>
            {rows?.length > 0 && (
              <a href="/ExploreCourses" className="text-blue-600 font-medium">
                Continue browsing →
              </a>
            )}
          </header>
          {!rows ? (
            <p role="status">Loading your cart…</p>
          ) : !rows.length ? (
            <section className="bg-white text-center border border-slate-200 rounded-2xl shadow-sm flex flex-col items-center px-6 py-16 sm:py-24">
              <div className="bg-blue-50 text-blue-600 grid place-items-center rounded-full w-24 h-24 mb-6">
                <ShoppingCart size={42} strokeWidth={1.7} />
              </div>
              <h2 className="font-bold text-2xl">Your cart is empty</h2>
              <p className="text-slate-500 my-3 max-w-sm">
                Add a course to your cart or revisit the courses you saved to
                your wishlist.
              </p>
              <div className="mt-5 flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <a
                  href="/ExploreCourses"
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3"
                >
                  Explore courses <ArrowRight size={18} />
                </a>
                <a
                  className="rounded-lg border border-slate-300 font-semibold px-6 py-3"
                  href="/my-wishlist"
                >
                  View wishlist
                </a>
              </div>
            </section>
          ) : (
            <div className="grid lg:grid-cols-[minmax(0,1fr)_21rem] items-start gap-6">
              <section className="bg-white shadow-sm border border-slate-200 rounded-2xl px-5 sm:px-7 divide-y divide-slate-200">
                <h2 className="text-lg py-5 font-semibold">
                  {rows.length} {rows.length === 1 ? "course" : "courses"} in
                  your cart
                </h2>
                {rows.map((c) => (
                  <article
                    key={c._id}
                    className="flex gap-4 sm:gap-6 py-6 flex-wrap sm:flex-nowrap items-start"
                  >
                    <div className="relative hidden sm:grid place-items-center rounded-xl w-36 shrink-0 aspect-video overflow-hidden bg-blue-50 text-blue-600">
                      <BookOpen />
                      {c.thumbnailUrl && (
                        <img
                          className="absolute inset-0 object-cover w-full h-full"
                          src={c.thumbnailUrl}
                          alt=""
                          onError={(e) => (e.currentTarget.hidden = true)}
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0 [overflow-wrap:anywhere]">
                      <h3 className="font-semibold text-lg leading-snug">
                        {c.title}
                      </h3>
                      <p className="text-sm text-slate-500 mt-2">
                        {[c.instructor?.name, c.category, c.difficulty]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <button
                        className="flex gap-2 items-center text-sm font-medium text-red-600 py-2 mt-2"
                        disabled={busy}
                        aria-label={"Remove " + c.title}
                        onClick={() => {
                          const rest = rows.filter((x) => x._id !== c._id);
                          localStorage.setItem(
                            cartKey(),
                            JSON.stringify(rest.map((x) => x._id)),
                          );
                          set(rest);
                          fail("");
                        }}
                      >
                        <Trash2 size={16} /> Remove
                      </button>
                    </div>
                    <b className="text-lg text-blue-600">
                      {c.price && c.status === "published"
                        ? inr(c.price)
                        : "Unavailable"}
                    </b>
                  </article>
                ))}
              </section>
              <aside className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm lg:sticky lg:top-24">
                <h2 className="font-bold text-xl">Order summary</h2>
                <div className="flex justify-between py-5 border-b border-slate-200 text-slate-500">
                  <span>Courses</span>
                  <span>{rows.length}</span>
                </div>
                <div className="flex justify-between py-5 text-xl font-bold">
                  <span>Total</span>
                  <span>{blocked ? "—" : inr(total)}</span>
                </div>
                <button
                  className="flex items-center justify-center gap-2 w-full text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 font-semibold py-3 rounded-lg"
                  disabled={busy || blocked}
                  onClick={pay}
                >
                  <LockKeyhole size={17} />
                  {busy ? "Redirecting…" : "Secure checkout"}
                </button>
                <p role="alert" className="text-red-600 mt-3">
                  {blocked ? "Remove unavailable courses to continue." : error}
                </p>
                <p className="text-sm text-slate-500">
                  {rows.length > 1
                    ? "Bundle refunds cover the entire order. Use individual checkout for coupons."
                    : "Payment is processed securely by Stripe."}
                </p>
              </aside>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
