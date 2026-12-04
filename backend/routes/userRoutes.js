import express from "express"
import { createUser, getUsers } from "../controllers/userController.js"
import { adminMiddleware } from "../middleware/adminMiddleware.js"

const router = express.Router()

router.get("/", adminMiddleware, getUsers)
router.post("/", adminMiddleware, createUser)

export default router
