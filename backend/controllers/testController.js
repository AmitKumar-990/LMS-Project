import Test from "../models/TestSession.js";
import { learning, progress } from "../services/access.js";
import { check } from "../middleware/auth.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Entry } from "../models/Entry.js";
export function valid(q) {
  return (
    typeof q.question === "string" &&
    q.question.trim() &&
    Array.isArray(q.options) &&
    q.options.length === 4 &&
    new Set(q.options).size === 4 &&
    q.options.every((o) => typeof o === "string" && o.trim()) &&
    Number.isInteger(q.correctAnswer) &&
    q.correctAnswer >= 0 &&
    q.correctAnswer < 4
  );
}
async function generate(course) {
  const bank = await Entry.find({ kind: "question", course: course.id });
  if (bank.length) return bank.map((b) => JSON.parse(b.text)).slice(0, 25);
  check(process.env.GEMINI_API_KEY, 503);
  const model = new GoogleGenerativeAI(
    process.env.GEMINI_API_KEY,
  ).getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { responseMimeType: "application/json" },
  });
  const context = course.chapters
    .map((c) => [c.title, c.description, c.transcript].join(" "))
    .join("\n")
    .slice(0, 45000);
  const result = await model.generateContent(
    'Write 25 multiple choice questions in JSON {"questions":[{"question":"...","options":["a","b","c","d"],"correctAnswer":0}]}. Use zero-based indexes. Source material: ' +
      course.title +
      " " +
      course.objectives +
      " " +
      context,
  );
  const { questions } = JSON.parse(result.response.text());
  check(
    Array.isArray(questions) &&
      questions.length === 25 &&
      questions.every(valid),
    502,
  );
  return questions;
}
const view = (t) => ({
  id: t.id,
  expiresAt: t.expiresAt,
  passMark: t.passMark,
  questions: t.questions.map(({ question, options }) => ({
    question,
    options,
  })),
});
const pending = new Map();
export async function startTest(req, res) {
  const userId = req.user.id,
    courseId = req.params.courseId;
  const { course, enrollment } = await learning(userId, courseId);
  check(
    progress(course, enrollment) === 100,
    403,
    "Complete every lesson first",
  );
  const activeKey = userId + ":" + course.id;
  if (!pending.has(activeKey))
    pending.set(
      activeKey,
      (async () => {
        const existing = await Test.findOne({ activeKey });
        if (existing?.expiresAt > new Date()) return existing;
        if (existing)
          await Test.updateOne(
            { activeKey },
            {
              $unset: { activeKey: 1 },
              completed: true,
              passed: false,
              score: 0,
            },
          );
        const questions = await generate(course);
        return Test.create({
          userId,
          courseId,
          questions,
          activeKey,
          passMark: course.passMark,
          expiresAt: new Date(Date.now() + course.minutes * 60000),
        });
      })().finally(() => pending.delete(activeKey)),
    );
  res.json(view(await pending.get(activeKey)));
}
export async function submit(req, res) {
  const t = await Test.findOne({
    _id: req.params.id,
    userId: req.user.id,
    completed: false,
  });
  check(
    t && t.expiresAt > new Date(),
    409,
    "Attempt expired or already submitted",
  );
  await learning(req.user.id, t.courseId);
  const { answers } = req.body;
  check(
    Array.isArray(answers) &&
      answers.length === t.questions.length &&
      answers.every((a) => Number.isInteger(a) && a >= -1 && a < 4),
  );
  const score = t.questions.filter(
    (q, i) => answers[i] === q.correctAnswer,
  ).length;
  const passed = score * 100 >= t.passMark * t.questions.length;
  check(
    (
      await Test.updateOne(
        { _id: t.id, completed: false },
        {
          $unset: { activeKey: 1 },
          completed: true,
          passed,
          ...(passed ? { certificate: crypto.randomUUID() } : {}),
          score,
          answers,
          submittedAt: new Date(),
        },
      )
    ).modifiedCount,
    409,
  );
  res.json({ score, passed, total: t.questions.length });
}
