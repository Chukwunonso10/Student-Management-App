import express from "express"
import { createExam, getExams, updateExamStatus } from "../controllers/examController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, getExams)
router.post("/", protect, authorize("Admin", "Teacher"), createExam)
router.put("/:id/status", protect, authorize("Admin", "Teacher"), updateExamStatus)

export default router
