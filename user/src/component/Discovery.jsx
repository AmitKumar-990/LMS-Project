import { useState, useEffect } from "react";
import api from "../axiosInstance";
import { inr } from "../money";
export default function Discovery() {
  const [data, set] = useState();
  useEffect(() => {
    api
      .get("/learning/discover")
      .then((r) => set(r.data))
      .catch(() => set(null));
  }, []);
  if (!data) return null;
  return (
    <aside className="tools mb-8">
      <h2>
        {data.streak} day streak · {data.completed} courses completed{" "}
        {data.streak >= 7
          ? "🏆 Weekly learner"
          : data.completed
            ? "★ Finisher"
            : ""}
      </h2>
      {data.courses.length > 0 && (
        <details>
          <summary>Suggested courses</summary>
          {data.courses.map((c) => (
            <p key={c._id}>
              <a href={"/course/" + c._id}>{c.title}</a> · {inr(c.price)}
            </p>
          ))}
        </details>
      )}
    </aside>
  );
}
