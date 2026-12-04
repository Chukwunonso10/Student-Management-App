import express from "express"
import { getAdmin, getMe, login, updateAdminProfile } from "../controllers/adminControllers.js"
import { adminMiddleware } from "../middleware/adminMiddleware.js";
import { handleAdminUploadPhoto } from "../helper.js";


const router = express.Router()

router.post("/login", login)

router.get("/me", adminMiddleware, getMe)
router.get("/getAll", adminMiddleware, getAdmin)

router.put("/updateProfile", adminMiddleware, handleAdminUploadPhoto, updateAdminProfile)


export default router;