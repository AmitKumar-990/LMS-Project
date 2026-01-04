import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function generateMCQs(course) {
    const model = genAI.getGenerativeModel({
        model: "gemini-1.5-flash",
    });

    const prompt = `
Generate EXACTLY 10 MCQ questions based on this course.

Rules:
- MCQ only
- 4 options each
- One correct answer
- Difficulty: medium
- Output ONLY valid JSON
- No extra text

JSON format:
[
  {
    "question": "",
    "options": ["", "", "", ""],
    "correctAnswer": 0
  }
]

Course Title: ${course.title}
Course Description: ${course.description}

Chapters:
${course.chapters.map((c, i) => `${i + 1}. ${c.title}: ${c.description}`).join("\n")}
`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  return JSON.parse(text);
}