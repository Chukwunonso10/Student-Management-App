import express from "express"
import {
    createClass,
    createResult,
    createSubject,
    getClasses,
    getDashboardOverview,
    getResults,
    getSubjects,
} from "../controllers/academicController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/dashboard/overview", protect, getDashboardOverview)

router.get("/classes", protect, getClasses)
router.post("/classes", protect, authorize("Admin"), createClass)

router.get("/subjects", protect, getSubjects)
router.post("/subjects", protect, authorize("Admin"), createSubject)

router.get("/results", protect, getResults)
router.post("/results", protect, authorize("Admin", "Teacher"), createResult)

export default router
