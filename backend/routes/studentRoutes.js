import express from "express"
import { assignStudentClass, createStudent, getStudents } from "../controllers/studentController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, authorize("Admin", "Teacher", "Guardian"), getStudents)
router.post("/", protect, authorize("Admin"), createStudent)
router.put("/:id/assign-class", protect, authorize("Admin", "Teacher"), assignStudentClass)

export default router
