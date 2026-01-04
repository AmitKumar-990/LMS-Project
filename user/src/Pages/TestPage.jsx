import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { startTest } from "../api/testAPI";
import { CheckCircle, XCircle } from "lucide-react";

export default function TestPage() {
  const { id } = useParams();

  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    startTest(id)
      .then((res) => setTest(res.data))
      .catch(() => setTest({ questions: [] }));
  }, [id]);

  const handleSelect = (qIndex, option) => {
    setAnswers({ ...answers, [qIndex]: option });
  };

  const handleSubmit = () => {
    let marks = 0;
    test.questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswer) marks++;
    });
    setScore(marks);
    setSubmitted(true);
  };

  if (!test) {
    return (
      <div className="min-h-screen flex items-center justify-center text-lg text-gray-600">
        Preparing your assessment…
      </div>
    );
  }

  if (!test.questions || test.questions.length === 0) {
    return (
      <div className="p-10 text-center text-red-600">
        No questions available for this course yet.
      </div>
    );
  }

  const total = test.questions.length;
  const percentage = Math.round((score / total) * 100);
  const passed = percentage >= 60;

  /* RESULT VIEW */
  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-white flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white shadow-xl rounded-2xl p-8 text-center">
          <h1 className="text-3xl font-bold mb-6">Assessment Result</h1>

          <div className="text-6xl font-bold text-blue-600 mb-4">
            {percentage}%
          </div>

          <p className="text-lg text-gray-700">
            Score: <strong>{score}</strong> / {total}
          </p>

          <div
            className={`mt-6 flex items-center justify-center gap-2 text-xl font-semibold ${
              passed ? "text-green-600" : "text-red-600"
            }`}
          >
            {passed ? <CheckCircle size={28} /> : <XCircle size={28} />}
            {passed ? "Passed" : "Failed"}
          </div>

          <p className="mt-4 text-gray-600">
            {passed
              ? "Congratulations! You are eligible for the certificate 🎓"
              : "You can reattempt the test after revision."}
          </p>

          <button
            onClick={() => window.location.reload()}
            className="mt-8 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Reattempt Test
          </button>
        </div>
      </div>
    );
  }

  /* TEST VIEW  */
  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Final Assessment
          </h1>
          <p className="text-gray-500 mt-1">
            Answer all questions carefully
          </p>

          {/* Progress */}
          <div className="mt-4 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 transition-all"
              style={{
                width: `${(Object.keys(answers).length / total) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* Questions */}
        <div className="space-y-6">
          {test.questions.map((q, i) => (
            <div
              key={i}
              className="bg-white rounded-xl shadow-sm border p-6"
            >
              <p className="font-semibold text-gray-800 mb-4">
                {i + 1}. {q.question}
              </p>

              <div className="space-y-3">
                {q.options.map((opt, idx) => {
                  const selected = answers[i] === opt;
                  return (
                    <label
                      key={idx}
                      className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition
                        ${
                          selected
                            ? "border-blue-600 bg-blue-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                    >
                      <input
                        type="radio"
                        name={`q-${i}`}
                        checked={selected}
                        onChange={() => handleSelect(i, opt)}
                        className="accent-blue-600"
                      />
                      <span className="text-gray-700">{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Submit Button */}
        <div className="sticky bottom-0 bg-gray-50 pt-6 pb-4 mt-10">
          <button
            onClick={handleSubmit}
            className="w-full py-4 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 transition shadow-lg"
          >
            Submit Test
          </button>
        </div>
      </div>
    </div>
  );
}
