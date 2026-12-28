import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../axiosInstance";
export default function TestPage() {
  const { id } = useParams();
  const [test, setTest] = useState(null),
    [result, setResult] = useState(null),
    [answers, setAnswers] = useState([]),
    [error, setError] = useState(""),
    [now, setNow] = useState(Date.now);
  useEffect(() => {
    api
      .post("/test/start/" + id)
      .then(({ data }) => setTest(data))
      .catch((err) =>
        setError(
          err.response?.data?.message || "Assessment unavailable. Retry later.",
        ),
      );
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [id]);
  async function submit() {
    try {
      const { data } = await api.post("/test/submit/" + test.id, {
        answers: test.questions.map((_, i) => answers[i] ?? -1),
      });
      setResult(data);
    } catch (e) {
      setError(e.response?.data?.message || "Could not submit.");
    }
  }
  const seconds = test
    ? Math.ceil((Date.parse(test.expiresAt) - now) / 1000)
    : 0;
  return (
    <main className="tools max-w-3xl mx-auto p-8">
      <h1>Final assessment</h1>
      {error ? (
        <p>
          {error} <a href="">Retry</a>
        </p>
      ) : result ? (
        <p>
          {result.passed ? "Passed" : "Keep practicing"} · {result.score}/
          {result.total} <Link to="/profile">Results & certificates</Link>
        </p>
      ) : !test ? (
        <p>Preparing your questions…</p>
      ) : seconds <= 0 ? (
        <p>
          Time expired. <a href="">Start again</a>
        </p>
      ) : (
        <>
          <p className="sticky top-0 bg-white p-4">
            {seconds}s remaining · Pass mark {test.passMark}%
          </p>
          {test.questions.map((q, i) => (
            <fieldset key={i} className="my-6">
              <legend>
                {i + 1}. {q.question}
              </legend>
              {q.options.map((o, j) => (
                <label className="block p-2" key={j}>
                  <input
                    type="radio"
                    name={"q" + i}
                    onChange={() => setAnswers((a) => ({ ...a, [i]: j }))}
                  />{" "}
                  {o}
                </label>
              ))}
            </fieldset>
          ))}
          <button onClick={submit}>Submit answers</button>
        </>
      )}
    </main>
  );
}
