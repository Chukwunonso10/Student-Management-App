import express from "express"
import { createGuardian, getGuardians, linkGuardianStudents } from "../controllers/guardianController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/", protect, authorize("Admin", "Teacher", "Guardian"), getGuardians)
router.post("/", protect, authorize("Admin"), createGuardian)
router.put("/:id/link-students", protect, authorize("Admin"), linkGuardianStudents)

export default router
