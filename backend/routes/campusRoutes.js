import express from "express"
import {
    createAddress,
    createAnnouncement,
    createEvent,
    deleteAnnouncement,
    getAddresses,
    getAnnouncements,
    getEvents,
} from "../controllers/campusController.js"
import { authorize, protect } from "../middleware/authMiddleware.js"

const router = express.Router()

router.get("/announcements", protect, getAnnouncements)
router.post("/announcements", protect, authorize("Admin", "Teacher"), createAnnouncement)
router.delete("/announcements/:id", protect, authorize("Admin"), deleteAnnouncement)

router.get("/events", protect, getEvents)
router.post("/events", protect, authorize("Admin", "Teacher"), createEvent)

router.get("/addresses", protect, getAddresses)
router.post("/addresses", protect, authorize("Admin"), createAddress)

export default router
