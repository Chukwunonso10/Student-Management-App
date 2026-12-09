import express from "express"
import { getAttendance, markAttendance } from "../controllers/attendanceController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, getAttendance)
router.post("/", protect, authorize("Admin", "Teacher"), markAttendance)

export default router
