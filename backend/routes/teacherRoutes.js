import express from "express"
import { createTeacher, getTeachers } from "../controllers/teacherController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, getTeachers)
router.post("/", protect, authorize("Admin"), createTeacher)

export default router
