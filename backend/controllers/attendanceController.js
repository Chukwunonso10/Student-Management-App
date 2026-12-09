import { Attendance } from "../model/attendanceModel.js"

function normalizeDateOnly(input) {
    const raw = input ? new Date(input) : new Date()
    if (Number.isNaN(raw.getTime())) return null
    return new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate()))
}

const serializeAttendance = (a) => ({
    id: a._id,
    date: a.date,
    status: a.status,
    note: a.note || "",
    markedAt: a.markedAt,
    class: a.class ? { id: a.class._id, className: a.class.className, classCode: a.class.classCode } : null,
    student: a.student?.user
        ? {
              id: a.student._id,
              name: `${a.student.user.firstName} ${a.student.user.lastName}`,
              email: a.student.user.email,
          }
        : null,
})

export const getAttendance = async (req, res, next) => {
    try {
        const { classId = "", date = "", status = "" } = req.query
        const filter = {}

        if (req.auth.role === "Student") {
            if (!req.auth.profileId) {
                return res.status(200).json({ success: true, count: 0, records: [] })
            }
            filter.student = req.auth.profileId
        } else if (req.auth.role === "Guardian") {
            const linkedIds = req.auth.linkedStudentIds || []
            if (linkedIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, records: [] })
            }
            filter.student = { $in: linkedIds }
        }

        if (classId && classId !== "all") filter.class = classId
        if (status && status !== "all") filter.status = status
        if (date) {
            const normalized = normalizeDateOnly(date)
            if (normalized) filter.date = normalized
        }

        const records = await Attendance.find(filter)
            .populate("class", "className classCode")
            .populate({ path: "student", populate: { path: "user", select: "firstName lastName email" } })
            .sort({ date: -1, createdAt: -1 })

        return res.status(200).json({
            success: true,
            count: records.length,
            records: records.map(serializeAttendance),
        })
    } catch (error) {
        next(error)
    }
}

/**
 * Marks attendance for one or many students in a class on a specific date (upserts by class + student + date).
 */
export const markAttendance = async (req, res, next) => {
    try {
        const { classId, date, records, studentId, status, note } = req.body || {}

        if (!classId) {
            return res.status(400).json({ success: false, error: true, message: "classId is required" })
        }

        const normalizedDate = normalizeDateOnly(date)
        if (!normalizedDate) {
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

        const saved = []
        for (const item of entries) {
            if (!item.studentId) continue
            const doc = await Attendance.findOneAndUpdate(
                { class: classId, student: item.studentId, date: normalizedDate },
                {
                    class: classId,
                    student: item.studentId,
                    date: normalizedDate,
                    status: item.status || "Present",
                    note: String(item.note || "").trim().slice(0, 100),
                    markedBy: req.auth.id,
                    teacher: req.auth.role === "Teacher" ? req.auth.profileId : null,
                    markedAt: new Date(),
                },
                { upsert: true, new: true }
            )
                .populate("class", "className classCode")
                .populate({ path: "student", populate: { path: "user", select: "firstName lastName email" } })

            saved.push(serializeAttendance(doc))
        }

        return res.status(200).json({
            success: true,
            message: `Attendance saved for ${saved.length} student${saved.length === 1 ? "" : "s"}`,
            count: saved.length,
            records: saved,
        })
    } catch (error) {
        next(error)
    }
}
