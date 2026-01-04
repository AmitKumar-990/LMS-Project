import express from "express";
import { startTest } from "../controll/testController.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

router.post("/start/:courseId", authMiddleware, startTest);

export default router;