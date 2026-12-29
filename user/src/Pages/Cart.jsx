import { useEffect, useState } from "react";
import api from "../axiosInstance";
import Navbar from "../component/home/Navbar";
import { cartKey, items } from "../cart";
const items = () => JSON.parse(localStorage.getItem(cartKey()) || "[]");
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
  return (
    <>
      <Navbar />
      <main className="tools mx-auto max-w-3xl pt-28 px-5">
        <h1>Shopping cart</h1>
        <a href="/ExploreCourses">Explore courses</a>
        {!rows ? (
          <p>Loading…</p>
        ) : rows.length ? (
          <>
            {rows.map((c) => (
              <article
                key={c._id}
                className="flex flex-wrap gap-3 justify-between"
              >
                <b>{c.title}</b>
                {c.price > 0 && inr(c.price)}
                <button
                  disabled={busy}
                  onClick={() => {
                    const rest = rows.filter((x) => x._id !== c._id);
                    localStorage.setItem(
                      cartKey(),
                      JSON.stringify(rest.map((x) => x._id)),
                    );
                    set(rest);
                  }}
                >
                  Remove
                </button>
              </article>
            ))}
            <p>
              Up to eight paid courses. Bundle refunds cover the entire order.
              Use individual checkout for coupons.
            </p>
            <button disabled={busy || rows.some((c) => !c.price)} onClick={pay}>
              Checkout · {inr(rows.reduce((n, c) => n + (c.price || 0), 0))}
            </button>
            <p role="alert">{error}</p>
          </>
        ) : (
          <p>Your cart is empty.</p>
        )}
      </main>
    </>
  );
}
