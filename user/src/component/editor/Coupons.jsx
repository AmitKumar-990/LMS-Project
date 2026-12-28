import { useState, useEffect } from "react";
import api from "../../axiosInstance";
export default function Coupons({ id }) {
  const url = "/workspace/course/" + id + "/coupons";
  const [items, setItems] = useState([]);
  const [message, setMessage] = useState("");
  useEffect(() => {
    api
      .get(url)
      .then((r) => setItems(r.data))
      .catch(() => setMessage("Coupons unavailable"));
  }, [url]);
  async function update(method, body) {
    try {
      setItems((await api.request({ url, method, data: body })).data);
      setMessage("Saved");
    } catch {
      setMessage("Check code, percentage and expiry. Use a unique code.");
    }
  }
  return (
    <section className="panel mt-6">
      <h2>Discount codes</h2>
      <form
        className="fields coupon"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.target));
          update("post", {
            ...values,
            expires: new Date(values.expires).toISOString(),
          });
        }}
      >
        <label>
          Coupon code
          <input
            name="code"
            required
            pattern="[A-Za-z0-9_\-]{3,32}"
            placeholder="WELCOME20"
          />
        </label>
        <label>
          Discount (%)
          <input
            name="percent"
            type="number"
            required
            min="1"
            max="95"
            placeholder="20"
          />
        </label>
        <label>
          Expires (local time)
          <input
            name="expires"
            aria-label="Expires"
            type="datetime-local"
            required
          />
        </label>
        <button>Add coupon</button>
      </form>
      {items.map((c) => (
        <article key={c._id}>
          {c.code} · {c.percent}% off through{" "}
          {new Date(c.expires).toLocaleString()}{" "}
          <button onClick={() => update("delete", { id: c._id })}>
            Remove
          </button>
        </article>
      ))}
      <p role="status">{message}</p>
    </section>
  );
}
