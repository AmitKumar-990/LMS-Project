import Course from "../models/Course.js";
import { GoogleGenerativeAI } from "@google/generative-ai";

if (!process.env.GEMINI_API_KEY) {
    console.error("❌ GEMINI_API_KEY is missing from .env file");
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper function for delay (used in retry logic)
const wait = (ms) => new Promise(res => setTimeout(res, ms));

export const startTest = async (req, res) => {
    try {
        const { courseId } = req.params;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        const chapters = course.chapters || [];
        const chapterText = chapters.length > 0 
            ? chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n") 
            : "No chapters provided";

        const prompt = `
            Generate a 25-question MCQ test for: ${course.title}.
            Description: ${course.description}
            Chapters to cover: ${chapterText}

            Return ONLY a JSON object with this exact structure:
            {"questions": [{"question": "...", "options": ["A", "B", "C", "D"], "correctAnswer": "A"}]}
        `;

        const modelsToTry = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash-8b"];
        let result;
        let success = false;

        for (const modelName of modelsToTry) {
            let attempts = 0;
            const maxAttempts = 2;

            while (attempts < maxAttempts && !success) {
                try {
                    const model = genAI.getGenerativeModel({ model: modelName });
                    result = await model.generateContent(prompt);
                    success = true;
                    console.log(`Test generated successfully using ${modelName}`);
                } catch (error) {
                    attempts++;
                    // If 503 (Overloaded) or 429 (Rate Limit), wait and retry
                    if ((error.status === 503 || error.status === 429) && attempts < maxAttempts) {
                        console.warn(`⚠️ ${modelName} busy (Attempt ${attempts}). Retrying in 2s...`);
                        await wait(2000);
                    } else {
                        console.error(`❌ ${modelName} failed, moving to next model or attempt.`);
                        break; // Exit while loop to try next model
                    }
                }
            }
            if (success) break; // Exit model loop
        }

        if (!success) {
            return res.status(503).json({ message: "AI services are currently overloaded. Please try again in a few moments." });
        }

        let text = result.response?.text() || "";
        
        // Clean JSON formatting if AI added markdown backticks
        text = text.replace(/```json|```/g, "").trim();

        try {
            const parsed = JSON.parse(text);
            if (!parsed.questions || parsed.questions.length === 0) {
                throw new Error("No questions found in JSON");
            }

            return res.json({
                courseId,
                questions: parsed.questions,
            });

        } catch (err) {
            console.error("❌ JSON Parse Error. Content received:", text);
            return res.status(500).json({ message: "AI returned invalid format. Please try again." });
        }

    } catch (err) {
        console.error("❌ Critical Test Controller Error:", err);
        res.status(500).json({ message: "An internal error occurred while generating the test." });
    }
};