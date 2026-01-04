import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { startTest } from "../api/testAPI";

export default function TestPage() {
  const { id } = useParams();

  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  // LOAD TEST
  useEffect(() => {
    startTest(id)
      .then((res) => setTest(res.data))
      .catch(() => setTest({ questions: [] }));
  }, [id]);

  // HANDLE OPTION SELECT
  const handleSelect = (qIndex, option) => {
    setAnswers({ ...answers, [qIndex]: option });
  };

  // SUBMIT TEST
  const handleSubmit = () => {
    let marks = 0;

    test.questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswer) {
        marks++;
      }
    });

    setScore(marks);
    setSubmitted(true);
  };

  // LOADING
  if (!test) return <div className="p-10">Prepairng your test…</div>;

  if (!test.questions || test.questions.length === 0) {
    return (
      <div className="p-10 text-red-600">
        No questions available for this course yet.
      </div>
    );
  }

  const total = test.questions.length;
  const percentage = Math.round((score / total) * 100);
  const passed = percentage >= 60;

  // RESULT VIEW
  if (submitted) {
    return (
      <div className="p-10 max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Test Result</h1>

        <div className="bg-white p-6 rounded shadow">
          <p className="text-lg">
            Score: <strong>{score}</strong> / {total}
          </p>
          <p className="text-lg mt-2">
            Percentage: <strong>{percentage}%</strong>
          </p>

          <p
            className={`mt-4 text-xl font-semibold ${
              passed ? "text-green-600" : "text-red-600"
            }`}
          >
            {passed ? "🎉 Passed" : "❌ Failed"}
          </p>

          {passed && (
            <p className="mt-4 text-gray-600">
              You are eligible for the certificate. 🎓
            </p>
          )}

          {!passed && (
            <p className="mt-4 text-gray-600">
              You can reattempt the test after revision.
            </p>
          )}
        </div>
      </div>
    );
  }

  // TEST VIEW
  return (
    <div className="p-10 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">Final Assessment</h1>

      {test.questions.map((q, i) => (
        <div key={i} className="mb-6 p-4 bg-white shadow rounded">
          <p className="font-semibold mb-3">
            {i + 1}. {q.question}
          </p>

          {q.options.map((opt, idx) => (
            <label key={idx} className="block mt-2 cursor-pointer">
              <input
                type="radio"
                name={`q-${i}`}
                value={opt}
                checked={answers[i] === opt}
                onChange={() => handleSelect(i, opt)}
                className="mr-2"
              />
              {opt}
            </label>
          ))}
        </div>
      ))}

      <button
        onClick={handleSubmit}
        className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        Submit Test
      </button>
    </div>
  );
}
