import { useEffect, useState } from "react";
import api from "../axiosInstance";
import { inr } from "../money";
export default function Billing() {
  const [data, set] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    api
      .get("/learning/billing")
      .then((r) => set(r.data))
      .catch(() => fail("Billing status unavailable."));
  }, []);
  async function open(portal) {
    try {
      location.assign(
        (await api.post("/learning/billing", { portal })).data.url,
      );
    } catch (e) {
      fail(e.response?.data?.message || "Stripe unavailable");
    }
  }
  if (error) return <p role="alert">{error}</p>;
  if (!data?.enabled && !data?.payouts) return null;
  return (
    <section className="panel tools">
      {data.enabled && (
        <>
          <h2>AI tutor membership · {data.active ? "Active" : "Inactive"}</h2>
          {!data.active && (
            <button onClick={() => open(false)}>
              Review subscription on Stripe
            </button>
          )}
          {data.portal && (
            <button onClick={() => open(true)}>Manage billing</button>
          )}
        </>
      )}
      {data.payouts && (
        <>
          <h2>Recent Stripe payouts</h2>
          {data.payouts.length
            ? data.payouts.map((p, i) => (
                <p key={i}>
                  {new Date(p.date * 1000).toLocaleDateString()} ·{" "}
                  {inr(p.amount / 100)} · {p.status}
                </p>
              ))
            : "No payouts yet"}
        </>
      )}
    </section>
  );
}
