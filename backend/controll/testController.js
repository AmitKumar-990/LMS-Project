// import Course from "../models/Course.js";
// import TestSession from "../models/TestSession.js";
// import { generateMCQs } from "../services/geminiService.js";

// export const startTest = async(req, res) => {
//     try {
//         const { courseId } = req.params;
//         const userId = req.user.id;

//         const course = await Course.findById(courseId).populate("chapters");
//         if (!course) return res.status(404).json({ message: "Course not found" });

//         // Prevent re-test
//         const existing = await TestSession.findOne({ userId, courseId });
//         if (existing) return res.json(existing);

//         const questions = await generateMCQs(course);

//         const test = await TestSession.create({
//             userId,
//             courseId,
//             questions,
//         });

//         res.json(test);
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ message: "AI test generation failed" });
//     }
// };

// import Course from "../models/Course.js";
// import { GoogleGenerativeAI } from "@google/generative-ai";

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// export const startTest = async(req, res) => {
//         try {
//             const { courseId } = req.params;

//             // 1️⃣ Get course with chapters
//             const course = await Course.findById(courseId).populate("chapters");
//             if (!course) {
//                 return res.status(404).json({ message: "Course not found" });
//             }

//             // 2️⃣ Build content context for AI
//             const courseText = `
// Course Title: ${course.title}
// Description: ${course.description}

// Chapters:
// ${course.chapters
//   .map(
//     (ch, i) =>
//       `${i + 1}. ${ch.title}: ${ch.description || ""}`
//   )
//   .join("\n")}
// `;

//     // 3️⃣ Gemini prompt
//     const prompt = `
// You are an expert instructor.

// Generate 25 multiple choice questions (MCQs) based on the following course.
// Each question must have:
// - question
// - 4 options
// - correctAnswer (exact option text)

// Return ONLY valid JSON in this format:
// {
//   "questions": [
//     {
//       "question": "",
//       "options": ["", "", "", ""],
//       "correctAnswer": ""
//     }
//   ]
// }

// Course content:
// ${courseText}
// `;

//     // 4️⃣ Call Gemini
//     const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

//     const result = await model.generateContent(prompt);
//     const responseText = result.response.text();

//     // 5️⃣ Parse AI JSON safely
//     const jsonStart = responseText.indexOf("{");
//     const jsonEnd = responseText.lastIndexOf("}") + 1;

//     const parsed = JSON.parse(responseText.slice(jsonStart, jsonEnd));

//     // 6️⃣ Send questions to frontend
//     res.json({
//       courseId,
//       questions: parsed.questions || [],
//     });

//   } catch (err) {
//     console.error("AI Test generation failed:", err);
//     res.status(500).json({ message: "Failed to generate test" });
//   }
// };


// export const startTest = async(req, res) => {
//     try {
//         const { courseId } = req.params;

//         // TEMP dummy questions (Gemini comes later)
//         const test = {
//             courseId,
//             questions: [{
//                     question: "What does MERN stand for?",
//                     options: [
//                         "MongoDB Express React Node",
//                         "MySQL Express React Node",
//                         "MongoDB Ember React Node",
//                         "MongoDB Express Redux Node",
//                     ],
//                     correctAnswer: "MongoDB Express React Node",
//                 },
//                 {
//                     question: "Which database is used in the MERN stack?",
//                     options: [
//                         "PostgreSQL",
//                         "MySQL",
//                         "MongoDB",
//                         "Firebase",
//                     ],
//                     correctAnswer: "MongoDB",
//                 },
//                 {
//                     question: "Which library is used to build the frontend in MERN?",
//                     options: [
//                         "Angular",
//                         "Vue",
//                         "React",
//                         "Svelte",
//                     ],
//                     correctAnswer: "React",
//                 },
//                 {
//                     question: "What is Express.js?",
//                     options: [
//                         "A database",
//                         "A frontend framework",
//                         "A backend framework for Node.js",
//                         "A programming language",
//                     ],
//                     correctAnswer: "A backend framework for Node.js",
//                 },
//                 {
//                     question: "Node.js is built on which engine?",
//                     options: [
//                         "SpiderMonkey",
//                         "Java Virtual Machine",
//                         "Chrome V8 Engine",
//                         "PHP Engine",
//                     ],
//                     correctAnswer: "Chrome V8 Engine",
//                 },
//             ],
//         };


//         res.json(test);
//     } catch (err) {
//         console.error(err);
//         res.status(500).json({ message: "Unable to generate test" });
//     }
// };

import Course from "../models/Course.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GEMINI_API_KEY) {
    console.error("❌ GEMINI_API_KEY is missing");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export const startTest = async(req, res) => {
    try {
        const { courseId } = req.params;

        // 1️⃣ Fetch course
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        const chapters = course.chapters || [];

        // 2️⃣ Safe chapter text
        const chapterText =
            chapters.length > 0 ?
            chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n") :
            "No chapters provided";

        // 3️⃣ Prompt
        const prompt = `
Generate 25 MCQ questions for this course.

Course Title: ${course.title}
Course Description: ${course.description}

Chapters:
${chapterText}

Rules:
- 4 options only
- 1 correct answer
- Beginner to intermediate
- Return ONLY JSON

Format:
{
  "questions": [
    {
      "question": "",
      "options": ["", "", "", ""],
      "correctAnswer": ""
    }
  ]
}
`;

        // 4️⃣ Gemini call
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash"
        });

        const result = await model.generateContent(prompt);
        let text = (result.response) ? result.response.text() : "No response received";

        if (!text) {
            return res.status(500).json({
                message: "Gemini returned empty response",
            });
        }

        // 5️⃣ Clean response
        text = text.replace(/```json|```/g, "").trim();

        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch (err) {
            console.error("❌ JSON parse failed:", text);
            return res.status(500).json({
                message: "Invalid AI response format",
            });
        }

        if (!parsed.questions || parsed.questions.length === 0) {
            return res.status(500).json({
                message: "No questions generated",
            });
        }

        // 6️⃣ Success
        res.json({
            courseId,
            questions: parsed.questions,
        });
    } catch (err) {
        console.error("❌ Test generation failed:", err);
        res.status(500).json({
            message: "Unable to generate test",
        });
    }
};