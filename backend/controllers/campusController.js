import { getPool, query } from "../config/db.js"

const serializeAnnouncement = (a) => ({
    id: String(a.id),
    title: a.title,
    description: a.description,
    category: a.category,
    targetAudience: a.targetAudience,
    expiresAt: a.expiresAt || null,
    createdAt: a.createdAt,
})

async function hydrateEvents(eventRows) {
    if (eventRows.length === 0) return []
    const ids = eventRows.map((e) => e.id)
    const placeholders = ids.map(() => "?").join(",")

    const classRows = await query(
        `SELECT ec.eventId, c.id AS classId, c.className, c.classCode
         FROM event_classes ec
         JOIN classes c ON c.id = ec.classId
         WHERE ec.eventId IN (${placeholders})`,
        ids
    )

    const map = new Map()
    for (const r of classRows) {
        const key = String(r.eventId)
        if (!map.has(key)) map.set(key, [])
        map.get(key).push({
            id: String(r.classId),
            className: r.className,
            classCode: r.classCode,
        })
    }

    return eventRows.map((e) => ({
        id: String(e.id),
        title: e.title,
        description: e.description || "",
        startDate: e.startDate,
        endDate: e.endDate,
        startTime: e.startTime,
        endTime: e.endTime,
        location: e.location || "",
        classes: map.get(String(e.id)) || [],
        createdAt: e.createdAt,
    }))
}

export const getAnnouncements = async (req, res, next) => {
    try {
        const { category = "", targetAudience = "", search = "" } = req.query
        const where = ["1 = 1"]
        const params = []

        if (category && category !== "all") {
            where.push("category = ?")
            params.push(category)
        }

        if (req.auth?.role === "Student") {
            where.push("targetAudience IN ('all', 'students')")
        } else if (req.auth?.role === "Teacher") {
            where.push("targetAudience IN ('all', 'teachers')")
        } else if (req.auth?.role === "Guardian") {
            where.push("targetAudience IN ('all', 'parents')")
        } else if (targetAudience && targetAudience !== "all") {
            where.push("targetAudience = ?")
            params.push(targetAudience)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(title LIKE ? OR description LIKE ?)")
            params.push(like, like)
        }

        const rows = await query(
            `SELECT id, title, description, category, targetAudience, expiresAt, createdAt
             FROM announcements
             WHERE ${where.join(" AND ")}
             ORDER BY createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            announcements: rows.map(serializeAnnouncement),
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

        const insertRes = await query(
            `INSERT INTO announcements (title, description, category, targetAudience, expiresAt)
             VALUES (?, ?, ?, ?, ?)`,
            [
                title.trim(),
                description.trim(),
                category,
                targetAudience,
                expiresAt ? expiresAt.slice(0, 10) : null,
            ]
        )

        const rows = await query(
            "SELECT id, title, description, category, targetAudience, expiresAt, createdAt FROM announcements WHERE id = ? LIMIT 1",
            [insertRes.insertId]
        )

        return res.status(201).json({
            success: true,
            message: "Announcement published successfully",
            announcement: serializeAnnouncement(rows[0]),
        })
    } catch (error) {
        next(error)
    }
}

export const deleteAnnouncement = async (req, res, next) => {
    try {
        const result = await query("DELETE FROM announcements WHERE id = ?", [req.params.id])
        if (result.affectedRows === 0) {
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
        const where = ["1 = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (req.auth.classId) {
                where.push(
                    "(e.id NOT IN (SELECT DISTINCT eventId FROM event_classes) OR e.id IN (SELECT eventId FROM event_classes WHERE classId = ?))"
                )
                params.push(req.auth.classId)
            } else {
                where.push("e.id NOT IN (SELECT DISTINCT eventId FROM event_classes)")
            }
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length > 0) {
                const ph = wardClassIds.map(() => "?").join(",")
                where.push(
                    `(e.id NOT IN (SELECT DISTINCT eventId FROM event_classes) OR e.id IN (SELECT eventId FROM event_classes WHERE classId IN (${ph})))`
                )
                params.push(...wardClassIds)
            } else {
                where.push("e.id NOT IN (SELECT DISTINCT eventId FROM event_classes)")
            }
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(e.title LIKE ? OR COALESCE(e.location, '') LIKE ? OR COALESCE(e.description, '') LIKE ?)")
            params.push(like, like, like)
        }

        const rows = await query(
            `SELECT id, title, description, startDate, endDate, startTime, endTime, location, createdAt
             FROM events e
             WHERE ${where.join(" AND ")}
             ORDER BY e.startDate ASC, e.createdAt DESC`,
            params
        )

        const hydrated = await hydrateEvents(rows)
        return res.status(200).json({
            success: true,
            count: hydrated.length,
            events: hydrated,
        })
    } catch (error) {
        next(error)
    }
}

export const createEvent = async (req, res, next) => {
    const conn = await getPool().getConnection()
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

        await conn.beginTransaction()
        const [eventRes] = await conn.execute(
            `INSERT INTO events (title, description, startDate, endDate, startTime, endTime, location)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                title.trim(),
                String(description).trim(),
                startDate.slice(0, 10),
                endDate.slice(0, 10),
                String(startTime).trim(),
                String(endTime).trim(),
                String(location).trim(),
            ]
        )

        for (const classId of Array.isArray(classIds) ? classIds.filter(Boolean) : []) {
            await conn.execute("INSERT IGNORE INTO event_classes (eventId, classId) VALUES (?, ?)", [
                eventRes.insertId,
                classId,
            ])
        }
        await conn.commit()

        const createdRows = await query(
            "SELECT id, title, description, startDate, endDate, startTime, endTime, location, createdAt FROM events WHERE id = ? LIMIT 1",
            [eventRes.insertId]
        )
        const [event] = await hydrateEvents(createdRows)

        return res.status(201).json({
            success: true,
            message: "Event scheduled successfully",
            event,
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}

export const getAddresses = async (req, res, next) => {
    try {
        const addresses = await query(
            "SELECT id, street, location, isActive, createdAt FROM addresses WHERE isActive = 1 ORDER BY createdAt DESC"
        )
        return res.status(200).json({
            success: true,
            count: addresses.length,
            addresses: addresses.map((a) => ({
                id: String(a.id),
                street: a.street,
                location: a.location,
                isActive: Boolean(a.isActive),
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

        const result = await query("INSERT INTO addresses (street, location) VALUES (?, ?)", [
            street.trim(),
            location.trim(),
        ])

        return res.status(201).json({
            success: true,
            message: "Address saved",
            address: {
                id: String(result.insertId),
                street: street.trim(),
                location: location.trim(),
                isActive: true,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getPublicOverview = async (req, res, next) => {
    try {
        const [
            stuCountRows,
            teaCountRows,
            clsCountRows,
            subCountRows,
            crsCountRows,
            courses,
            classes,
            events,
            announcements,
            addresses,
        ] = await Promise.all([
            query("SELECT COUNT(*) AS total FROM students"),
            query("SELECT COUNT(*) AS total FROM teachers"),
            query("SELECT COUNT(*) AS total FROM classes WHERE isActive = 1"),
            query("SELECT COUNT(*) AS total FROM subjects WHERE isActive = 1"),
            query("SELECT COUNT(*) AS total FROM courses WHERE courseStatus = 'Active'"),
            query(
                "SELECT id, courseName, courseCode, courseType FROM courses WHERE courseStatus = 'Active' ORDER BY createdAt DESC LIMIT 12"
            ),
            query(
                "SELECT id, className, classCode, academicYear, grade FROM classes WHERE isActive = 1 ORDER BY createdAt DESC LIMIT 12"
            ),
            query(
                "SELECT id, title, description, startDate, endDate, startTime, endTime, location FROM events ORDER BY startDate ASC LIMIT 12"
            ),
            query(
                "SELECT id, title, description, category, targetAudience, createdAt FROM announcements WHERE targetAudience = 'all' ORDER BY createdAt DESC LIMIT 6"
            ),
            query("SELECT id, street, location FROM addresses WHERE isActive = 1 ORDER BY createdAt DESC"),
        ])

        return res.status(200).json({
            success: true,
            stats: {
                studentCount: Number(stuCountRows[0]?.total || 0),
                teacherCount: Number(teaCountRows[0]?.total || 0),
                classCount: Number(clsCountRows[0]?.total || 0),
                subjectCount: Number(subCountRows[0]?.total || 0),
                courseCount: Number(crsCountRows[0]?.total || 0),
                eventCount: events.length,
            },
            courses: courses.map((c) => ({
                id: String(c.id),
                courseName: c.courseName,
                courseCode: c.courseCode,
                courseType: c.courseType,
            })),
            classes: classes.map((c) => ({
                id: String(c.id),
                className: c.className,
                classCode: c.classCode,
                academicYear: c.academicYear,
                grade: c.grade,
            })),
            events: events.map((e) => ({
                id: String(e.id),
                title: e.title,
                description: e.description || "",
                startDate: e.startDate,
                endDate: e.endDate,
                startTime: e.startTime,
                endTime: e.endTime,
                location: e.location || "",
                classes: [],
            })),
            announcements: announcements.map(serializeAnnouncement),
            addresses: addresses.map((a) => ({
                id: String(a.id),
                street: a.street,
                location: a.location,
            })),
        })
    } catch (error) {
        next(error)
    }
}

export const submitContactInquiry = async (req, res, next) => {
    try {
        const { name, email, subject = "Admissions Inquiry", message } = req.body || {}
        if (!name?.trim() || !email?.trim() || !message?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "name, email, and message are required",
            })
        }

        const insertRes = await query(
            "INSERT INTO inquiries (name, email, subject, message) VALUES (?, ?, ?, ?)",
            [name.trim(), email.trim().toLowerCase(), String(subject).trim(), message.trim()]
        )

        const rows = await query("SELECT id, name, subject, createdAt FROM inquiries WHERE id = ? LIMIT 1", [
            insertRes.insertId,
        ])
        const created = rows[0]

        return res.status(201).json({
            success: true,
            message: "Your inquiry has been saved. Our team will respond shortly.",
            inquiry: {
                id: String(created.id),
                name: created.name,
                subject: created.subject,
                createdAt: created.createdAt,
            },
        })
    } catch (error) {
        next(error)
    }
}
