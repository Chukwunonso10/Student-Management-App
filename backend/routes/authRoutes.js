import express from "express"
import { getCurrentUser, unifiedLogin } from "../controllers/authController.js"
import { protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.post("/login", unifiedLogin)
router.get("/me", protect, getCurrentUser)

export default router
