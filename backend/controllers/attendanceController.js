import { getPool, query } from "../config/db.js"

function normalizeDateString(input) {
    const raw = input ? new Date(input) : new Date()
    if (Number.isNaN(raw.getTime())) return null
    return raw.toISOString().slice(0, 10)
}

const serializeAttendance = (a) => ({
    id: String(a.id),
    date: a.date,
    status: a.status,
    note: a.note || "",
    markedAt: a.markedAt,
    class: a.classId ? { id: String(a.classId), className: a.className, classCode: a.classCode } : null,
    student: a.studentId
        ? {
              id: String(a.studentId),
              name: a.studentFirstName ? `${a.studentFirstName} ${a.studentLastName}` : "Student",
              email: a.studentEmail || "",
          }
        : null,
})

const ATTENDANCE_SELECT = `
    SELECT att.id, att.date, att.status, att.note, att.markedAt, att.classId, att.studentId,
           c.className, c.classCode,
           u.firstName AS studentFirstName, u.lastName AS studentLastName, u.email AS studentEmail
    FROM attendance att
    LEFT JOIN classes c ON c.id = att.classId
    LEFT JOIN students s ON s.id = att.studentId
    LEFT JOIN users u ON u.id = s.userId
`

export const getAttendance = async (req, res, next) => {
    try {
        const { classId = "", date = "", status = "" } = req.query
        const where = ["1 = 1"]
        const params = []

        if (req.auth.role === "Student") {
            if (!req.auth.profileId) {
                return res.status(200).json({ success: true, count: 0, records: [] })
            }
            where.push("att.studentId = ?")
            params.push(req.auth.profileId)
        } else if (req.auth.role === "Guardian") {
            const linkedIds = req.auth.linkedStudentIds || []
            if (linkedIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, records: [] })
            }
            where.push(`att.studentId IN (${linkedIds.map(() => "?").join(",")})`)
            params.push(...linkedIds)
        }

        if (classId && classId !== "all") {
            where.push("att.classId = ?")
            params.push(classId)
        }
        if (status && status !== "all") {
            where.push("att.status = ?")
            params.push(status)
        }
        if (date) {
            const normalized = normalizeDateString(date)
            if (normalized) {
                where.push("att.date = ?")
                params.push(normalized)
            }
        }

        const rows = await query(
            `${ATTENDANCE_SELECT} WHERE ${where.join(" AND ")} ORDER BY att.date DESC, att.createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            records: rows.map(serializeAttendance),
        })
    } catch (error) {
        next(error)
    }
}

export const markAttendance = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const { classId, date, records, studentId, status, note } = req.body || {}

        if (!classId) {
            return res.status(400).json({ success: false, error: true, message: "classId is required" })
        }

        const dateStr = normalizeDateString(date)
        if (!dateStr) {
            return res.status(400).json({ success: false, error: true, message: "Valid date is required" })
        }

        const entries = Array.isArray(records)
            ? records
            : studentId
              ? [{ studentId, status: status || "Present", note: note || "" }]
              : []

        if (entries.length === 0) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "At least one attendance record is required",
            })
        }

        const teacherId = req.auth.role === "Teacher" ? req.auth.profileId : null
        const savedStudentIds = []

        await conn.beginTransaction()
        for (const item of entries) {
            if (!item.studentId) continue
            await conn.execute(
                `INSERT INTO attendance (classId, studentId, teacherId, status, note, markedBy, markedAt, date)
                 VALUES (?, ?, ?, ?, ?, ?, NOW(), ?)
                 ON DUPLICATE KEY UPDATE
                   status = VALUES(status),
                   note = VALUES(note),
                   markedBy = VALUES(markedBy),
                   teacherId = VALUES(teacherId),
                   markedAt = NOW()`,
                [
                    classId,
                    item.studentId,
                    teacherId,
                    item.status || "Present",
                    String(item.note || "").trim().slice(0, 100),
                    req.auth.id,
                    dateStr,
                ]
            )
            savedStudentIds.push(item.studentId)
        }
        await conn.commit()

        let saved = []
        if (savedStudentIds.length > 0) {
            const placeholders = savedStudentIds.map(() => "?").join(",")
            const rows = await query(
                `${ATTENDANCE_SELECT} WHERE att.classId = ? AND att.date = ? AND att.studentId IN (${placeholders})`,
                [classId, dateStr, ...savedStudentIds]
            )
            saved = rows.map(serializeAttendance)
        }

        return res.status(200).json({
            success: true,
            message: `Attendance saved for ${saved.length} student${saved.length === 1 ? "" : "s"}`,
            count: saved.length,
            records: saved,
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}
