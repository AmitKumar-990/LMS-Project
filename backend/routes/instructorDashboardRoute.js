import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import {
  getInstructorDashboard,
} from "../controll/instructorDashboardController.js";

const router = express.Router();

// Instructor only
router.get("/dashboard", authMiddleware, getInstructorDashboard);

export default router;
