import { query } from "../config/db.js"

const serializeAssignment = (a) => ({
    id: String(a.id),
    name: a.name || a.title,
    title: a.title,
    type: a.type,
    score: Number(a.score),
    submissionType: a.submissionType,
    allowedFileType: a.allowedFileType,
    class: a.classId ? { id: String(a.classId), className: a.className, classCode: a.classCode } : null,
    subject: a.subjectId ? { id: String(a.subjectId), name: a.subjectName, code: a.subjectCode } : null,
    dueDate: a.dueDate,
    instructions: a.instructions || "",
    createdAt: a.createdAt,
})

const ASSIGNMENT_SELECT = `
    SELECT a.id, a.name, a.title, a.type, a.score, a.submissionType, a.allowedFileType,
           a.classId, a.subjectId, a.dueDate, a.instructions, a.createdAt,
           c.className, c.classCode,
           sub.name AS subjectName, sub.code AS subjectCode
    FROM assignments a
    LEFT JOIN classes c ON c.id = a.classId
    LEFT JOIN subjects sub ON sub.id = a.subjectId
`

export const getAssignments = async (req, res, next) => {
    try {
        const { classId = "", type = "", search = "" } = req.query
        const where = ["a.isActive = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, assignments: [] })
            }
            where.push("a.classId = ?")
            params.push(req.auth.classId)
        } else if (classId && classId !== "all") {
            where.push("a.classId = ?")
            params.push(classId)
        }

        if (type && type !== "all") {
            where.push("a.type = ?")
            params.push(type)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(a.title LIKE ? OR COALESCE(a.name, '') LIKE ? OR COALESCE(sub.name, '') LIKE ?)")
            params.push(like, like, like)
        }

        const rows = await query(
            `${ASSIGNMENT_SELECT} WHERE ${where.join(" AND ")} ORDER BY COALESCE(a.dueDate, '9999-12-31') ASC, a.createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            assignments: rows.map(serializeAssignment),
        })
    } catch (error) {
        next(error)
    }
}

export const createAssignment = async (req, res, next) => {
    try {
        const {
            title,
            type = "Homework",
            score = 100,
            submissionType = "ONLINE_FILE",
            allowedFileType = "pdf",
            classId,
            subjectId,
            dueDate,
            instructions = "",
        } = req.body || {}

        if (!title?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Assignment title is required",
            })
        }

        const shortName = title.trim().slice(0, 30)
        const insertRes = await query(
            `INSERT INTO assignments (name, title, type, score, submissionType, allowedFileType, classId, subjectId, dueDate, instructions)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                shortName,
                title.trim(),
                type,
                Number(score) || 100,
                submissionType,
                allowedFileType,
                classId || null,
                subjectId || null,
                dueDate ? dueDate.slice(0, 10) : null,
                String(instructions).trim(),
            ]
        )

        const rows = await query(`${ASSIGNMENT_SELECT} WHERE a.id = ? LIMIT 1`, [insertRes.insertId])

        return res.status(201).json({
            success: true,
            message: "Assignment created successfully",
            assignment: serializeAssignment(rows[0]),
        })
    } catch (error) {
        next(error)
    }
}
