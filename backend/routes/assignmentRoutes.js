import express from "express"
import { createAssignment, getAssignments } from "../controllers/assignmentController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, getAssignments)
router.post("/", protect, authorize("Admin", "Teacher"), createAssignment)

export default router
