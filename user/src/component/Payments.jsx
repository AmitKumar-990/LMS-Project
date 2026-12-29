import { useState } from "react";
import api from "../axiosInstance";
import { inr, netSales } from "../money";
export default function Payments({ payments, user, setSelected, refund }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(10);
  const gross =
    payments.reduce(
      (n, p) =>
        n +
        (["succeeded", "refunded"].includes(p.status)
          ? Math.round(p.amount * 100)
          : 0),
      0,
    ) / 100;
  const rows = payments.filter((p) =>
    [p.courseId?.title || "Course unavailable", p.status, p.amount]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const estimated = payments.some((p) => p.estimated);
  return (
    <section className="panel ledger" id="payments">
      <div className="ledger-heading">
        <div>
          <p>
            {user.role === "admin"
              ? "Platform net sales"
              : user.role === "instructor"
                ? "Net sales before fees"
                : "Total paid"}
            {estimated ? " (estimated)" : ""}
          </p>
          <strong>{inr(netSales(payments))}</strong>
          <p>
            Gross {inr(gross)} · Refunds{" "}
            {inr(
              payments.reduce((n, p) => n + Math.round(p.refunded * 100), 0) /
                100,
            )}
          </p>
        </div>
        {payments.length > 0 && (
          <input
            type="search"
            placeholder="Search payments"
            aria-label="Search payments"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(10);
            }}
          />
        )}
      </div>
      {estimated && (
        <p className="estimate">
          Older payments marked “Estimated” assume paise. Verify against Stripe
          before issuing refunds.
        </p>
      )}
      {!rows.length && (
        <p>
          {payments.length
            ? "No matching payments."
            : "No transactions recorded."}
        </p>
      )}
      {rows.slice(0, limit).map((p) => (
        <div className="transaction" key={p._id}>
          <div>
            <b>{p.courseId?.title || "Course unavailable"}</b>
            <small>
              {new Date(p.createdAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}{" "}
              · {p.status}
              {p.cartSize ? " · Bundle of " + p.cartSize : ""}
              {p.estimated ? " · Estimated" : ""}
            </small>
          </div>
          <div className="amount">
            <b>{inr(p.amount)}</b>
            {p.commissionPaise != null && (
              <small>Original commission {inr(p.commissionPaise / 100)}</small>
            )}
            {p.refunded > 0 && <small>Refunded {inr(p.refunded)}</small>}
          </div>
          {refund ? (
            <div className="tx-buttons">
              {p.status === "succeeded" && (
                <button className="danger" onClick={() => refund(p)}>
                  {p.cartSize ? "Refund all" : "Refund"}
                </button>
              )}
            </div>
          ) : (
            user._id === p.studentId && (
              <div className="tx-buttons">
                <button onClick={() => setSelected(p)}>Receipt</button>
                {p.invoiceId && (
                  <button
                    onClick={() =>
                      api
                        .get("/payments/invoice/" + p._id)
                        .then((r) => location.assign(r.data.url))
                        .catch(() => alert("Invoice not ready yet"))
                    }
                  >
                    Invoice
                  </button>
                )}
              </div>
            )
          )}
        </div>
      ))}
      {rows.length > limit && (
        <button onClick={() => setLimit(limit + 10)}>Show more payments</button>
      )}
    </section>
  );
}
