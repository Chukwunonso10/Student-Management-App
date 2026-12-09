import express from "express"
import { createCourse, getCourses } from "../controllers/courseController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, getCourses)
router.post("/", protect, authorize("Admin"), createCourse)

export default router
