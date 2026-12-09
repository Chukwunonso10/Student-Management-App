import { Announcement } from "../model/announcementModel.js"
import { Event } from "../model/eventModel.js"
import { Address } from "../model/addressModel.js"

const serializeAnnouncement = (a) => ({
    id: a._id,
    title: a.title,
    description: a.description,
    category: a.category,
    targetAudience: a.targetAudience,
    expiresAt: a.expiresAt || null,
    createdAt: a.createdAt,
})

const serializeEvent = (e) => ({
    id: e._id,
    title: e.title,
    description: e.description || "",
    startDate: e.startDate,
    endDate: e.endDate,
    startTime: e.startTime,
    endTime: e.endTime,
    location: e.location || "",
    classes: (e.classes || []).map((c) => ({
        id: c._id,
        className: c.className,
        classCode: c.classCode,
    })),
    createdAt: e.createdAt,
})

export const getAnnouncements = async (req, res, next) => {
    try {
        const { category = "", targetAudience = "", search = "" } = req.query
        const filter = {}

        if (category && category !== "all") filter.category = category

        if (req.auth?.role === "Student") {
            filter.targetAudience = { $in: ["all", "students"] }
        } else if (req.auth?.role === "Teacher") {
            filter.targetAudience = { $in: ["all", "teachers"] }
        } else if (req.auth?.role === "Guardian") {
            filter.targetAudience = { $in: ["all", "parents"] }
        } else if (targetAudience && targetAudience !== "all") {
            filter.targetAudience = targetAudience
        }

        const items = await Announcement.find(filter).sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = items.filter((a) => {
            if (!searchTerm) return true
            return (
                a.title.toLowerCase().includes(searchTerm) ||
                a.description.toLowerCase().includes(searchTerm)
            )
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            announcements: filtered.map(serializeAnnouncement),
        })
    } catch (error) {
        next(error)
    }
}

export const createAnnouncement = async (req, res, next) => {
    try {
        const { title, description, category = "general", targetAudience = "all", expiresAt } = req.body || {}

        if (!title?.trim() || !description?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "title and description are required",
            })
        }

        const created = await Announcement.create({
            title: title.trim(),
            description: description.trim(),
            category,
            targetAudience,
            ...(expiresAt && { expiresAt: new Date(expiresAt) }),
        })

        return res.status(201).json({
            success: true,
            message: "Announcement published successfully",
            announcement: serializeAnnouncement(created),
        })
    } catch (error) {
        next(error)
    }
}

export const deleteAnnouncement = async (req, res, next) => {
    try {
        const deleted = await Announcement.findByIdAndDelete(req.params.id)
        if (!deleted) {
            return res.status(404).json({ success: false, error: true, message: "Announcement not found" })
        }
        return res.status(200).json({ success: true, message: "Announcement deleted" })
    } catch (error) {
        next(error)
    }
}

export const getEvents = async (req, res, next) => {
    try {
        const { search = "" } = req.query
        const filter = {}

        if (req.auth?.role === "Student") {
            filter.$or = [
                { classes: { $size: 0 } },
                ...(req.auth.classId ? [{ classes: req.auth.classId }] : []),
            ]
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            filter.$or = [
                { classes: { $size: 0 } },
                ...(wardClassIds.length > 0 ? [{ classes: { $in: wardClassIds } }] : []),
            ]
        }

        const events = await Event.find(filter)
            .populate("classes", "className classCode")
            .sort({ startDate: 1, createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = events.filter((e) => {
            if (!searchTerm) return true
            return (
                e.title.toLowerCase().includes(searchTerm) ||
                (e.location || "").toLowerCase().includes(searchTerm) ||
                (e.description || "").toLowerCase().includes(searchTerm)
            )
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            events: filtered.map(serializeEvent),
        })
    } catch (error) {
        next(error)
    }
}

export const createEvent = async (req, res, next) => {
    try {
        const {
            title,
            description = "",
            startDate,
            endDate,
            startTime,
            endTime,
            location = "",
            classIds = [],
        } = req.body || {}

        if (!title?.trim() || !startDate || !endDate || !startTime || !endTime) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "title, startDate, endDate, startTime, and endTime are required",
            })
        }

        const created = await Event.create({
            title: title.trim(),
            description: String(description).trim(),
            startDate: new Date(startDate),
            endDate: new Date(endDate),
            startTime: String(startTime).trim(),
            endTime: String(endTime).trim(),
            location: String(location).trim(),
            classes: Array.isArray(classIds) ? classIds.filter(Boolean) : [],
        })

        const populated = await Event.findById(created._id).populate("classes", "className classCode")

        return res.status(201).json({
            success: true,
            message: "Event scheduled successfully",
            event: serializeEvent(populated),
        })
    } catch (error) {
        next(error)
    }
}

export const getAddresses = async (req, res, next) => {
    try {
        const addresses = await Address.find({ isActive: true }).sort({ createdAt: -1 })
        return res.status(200).json({
            success: true,
            count: addresses.length,
            addresses: addresses.map((a) => ({
                id: a._id,
                street: a.street,
                location: a.location,
                isActive: a.isActive,
                createdAt: a.createdAt,
            })),
        })
    } catch (error) {
        next(error)
    }
}

export const createAddress = async (req, res, next) => {
    try {
        const { street, location } = req.body || {}
        if (!street?.trim() || !location?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "street and location are required",
            })
        }

        const created = await Address.create({
            street: street.trim(),
            location: location.trim(),
        })

        return res.status(201).json({
            success: true,
            message: "Address saved",
            address: {
                id: created._id,
                street: created.street,
                location: created.location,
                isActive: created.isActive,
            },
        })
    } catch (error) {
        next(error)
    }
}
