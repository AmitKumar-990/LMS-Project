import { Router } from "express";
import { startTest, submit } from "../controllers/testController.js";
const router = Router();
router.post("/start/:courseId", startTest);
router.post("/submit/:id", submit);
export default router;
