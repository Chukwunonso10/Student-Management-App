import { query } from "../config/db.js"

const serializeExam = (e) => ({
    id: String(e.id),
    title: e.title || "",
    subject: e.subject,
    examType: e.examType || "Others",
    class: e.classId ? { id: String(e.classId), className: e.className, classCode: e.classCode } : null,
    teacher:
        e.teacherId && e.teacherFirstName
            ? { id: String(e.teacherId), name: `${e.teacherFirstName} ${e.teacherLastName}` }
            : null,
    examDate: e.examDate,
    startTime: e.startTime,
    endTime: e.endTime,
    duration: Number(e.duration),
    totalMark: Number(e.totalMark),
    passMark: Number(e.passMark),
    status: e.status,
    instruction: e.instruction || "",
    createdAt: e.createdAt,
})

const EXAM_SELECT = `
    SELECT e.id, e.title, e.subject, e.examType, e.classId, e.teacherId,
           e.examDate, e.startTime, e.endTime, e.duration, e.totalMark, e.passMark,
           e.status, e.instruction, e.createdAt,
           c.className, c.classCode,
           u.firstName AS teacherFirstName, u.lastName AS teacherLastName
    FROM exams e
    LEFT JOIN classes c ON c.id = e.classId
    LEFT JOIN teachers t ON t.id = e.teacherId
    LEFT JOIN users u ON u.id = t.userId
`

export const getExams = async (req, res, next) => {
    try {
        const { classId = "", status = "", search = "" } = req.query
        const where = ["e.isActive = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, exams: [] })
            }
            where.push("e.classId = ?")
            params.push(req.auth.classId)
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, exams: [] })
            }
            where.push(`e.classId IN (${wardClassIds.map(() => "?").join(",")})`)
            params.push(...wardClassIds)
        } else if (classId && classId !== "all") {
            where.push("e.classId = ?")
            params.push(classId)
        }

        if (status && status !== "all") {
            where.push("e.status = ?")
            params.push(status)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(e.title LIKE ? OR e.subject LIKE ?)")
            params.push(like, like)
        }

        const rows = await query(
            `${EXAM_SELECT} WHERE ${where.join(" AND ")} ORDER BY e.examDate ASC, e.createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            exams: rows.map(serializeExam),
        })
    } catch (error) {
        next(error)
    }
}

export const createExam = async (req, res, next) => {
    try {
        const {
            title,
            subject,
            examType = "Mid",
            classId,
            teacherId,
            examDate,
            startTime,
            endTime,
            duration,
            totalMark = 100,
            passMark = 50,
            status = "Scheduled",
            instruction = "",
        } = req.body || {}

        if (!title?.trim() || !subject?.trim() || !classId || !examDate || !startTime || !endTime || !duration) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "title, subject, classId, examDate, startTime, endTime, and duration are required",
            })
        }

        const insertRes = await query(
            `INSERT INTO exams (title, subject, examType, classId, teacherId, examDate, startTime, endTime, duration, totalMark, passMark, status, instruction)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                title.trim(),
                subject.trim(),
                examType,
                classId,
                teacherId || null,
                examDate.slice(0, 10),
                String(startTime).trim(),
                String(endTime).trim(),
                Number(duration),
                Number(totalMark),
                Number(passMark),
                status,
                String(instruction).trim(),
            ]
        )

        const rows = await query(`${EXAM_SELECT} WHERE e.id = ? LIMIT 1`, [insertRes.insertId])

        return res.status(201).json({
            success: true,
            message: "Exam scheduled successfully",
            exam: serializeExam(rows[0]),
        })
    } catch (error) {
        next(error)
    }
}

export const updateExamStatus = async (req, res, next) => {
    try {
        const { id } = req.params
        const { status } = req.body || {}

        const allowed = ["Completed", "Ongoing", "Scheduled", "Cancelled"]
        if (!allowed.includes(status)) {
            return res.status(400).json({
                success: false,
                error: true,
                message: `Status must be one of: ${allowed.join(", ")}`,
            })
        }

        const updateRes = await query("UPDATE exams SET status = ? WHERE id = ?", [status, id])
        if (updateRes.affectedRows === 0) {
            return res.status(404).json({ success: false, error: true, message: "Exam not found" })
        }

        const rows = await query(`${EXAM_SELECT} WHERE e.id = ? LIMIT 1`, [id])

        return res.status(200).json({
            success: true,
            message: `Exam marked as ${status}`,
            exam: serializeExam(rows[0]),
        })
    } catch (error) {
        next(error)
    }
}
