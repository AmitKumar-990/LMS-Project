import { cartKey, items } from "../cart";
import { useEffect, useState } from "react";
import api from "../axiosInstance";
import { Link, useNavigate } from "react-router-dom";
export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [pending, setPending] = useState(true);
  useEffect(() => {
    let active = true,
      timer,
      count = 0;
    async function poll() {
      try {
        const id = new URLSearchParams(location.search).get("session");
        const { data } = await api.get(
          "/payments/status/" + encodeURIComponent(id),
        );
        if (!active) return;
        if (data.ready && data.cart)
          localStorage.setItem(
            cartKey(),
            JSON.stringify(items().filter((x) => !data.cart.includes(x))),
          );
        if (data.ready) return navigate("/my-courses", { replace: true });
        if (++count < 30) {
          timer = setTimeout(poll, 2000);
          return;
        }
      } catch {
        if (!active) return;
      }
      setPending(false);
    }
    poll();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [navigate]);
  return (
    <main className="p-16">
      {pending
        ? "Confirming payment…"
        : "Confirmation pending. Check your library before paying again."}{" "}
      <Link to="/my-courses">My courses</Link>
    </main>
  );
}
