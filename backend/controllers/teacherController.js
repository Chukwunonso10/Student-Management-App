import bcrypt from "bcryptjs"
import { getPool, query } from "../config/db.js"
import { findEmailConflict } from "../helper.js"

const serializeTeacherRow = (row) => ({
    id: String(row.id),
    userId: row.userId ? String(row.userId) : null,
    firstName: row.firstName || "",
    lastName: row.lastName || "",
    email: row.email || "",
    isActive: Boolean(row.isActive),
    class: row.classId
        ? {
              id: String(row.classId),
              className: row.className,
              classCode: row.classCode,
          }
        : null,
    createdAt: row.createdAt,
})

const TEACHER_SELECT = `
    SELECT t.id, t.userId, t.classId, t.createdAt,
           u.firstName, u.lastName, u.email, u.isActive, u.isDeleted,
           c.className, c.classCode
    FROM teachers t
    JOIN users u ON u.id = t.userId
    LEFT JOIN classes c ON c.id = t.classId
`

export const getTeachers = async (req, res, next) => {
    try {
        const { search = "" } = req.query
        const where = ["u.isDeleted = 0"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, teachers: [] })
            }
            where.push(
                `(t.classId = ? OR t.id IN (SELECT DISTINCT teacherId FROM subjects WHERE classId = ? AND teacherId IS NOT NULL) OR t.id IN (SELECT teacherId FROM class_teachers WHERE classId = ?))`
            )
            params.push(req.auth.classId, req.auth.classId, req.auth.classId)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR u.email LIKE ?)")
            params.push(like, like)
        }

        const rows = await query(
            `${TEACHER_SELECT} WHERE ${where.join(" AND ")} ORDER BY t.createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            teachers: rows.map(serializeTeacherRow),
        })
    } catch (error) {
        next(error)
    }
}

export const createTeacher = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const { firstName, lastName, email, password, gender = "Others" } = req.body || {}
        if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "firstName, lastName, email, and password are required",
            })
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Password must be at least 8 characters long",
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const conflictMessage = await findEmailConflict(normalizedEmail)
        if (conflictMessage) {
            return res.status(409).json({
                success: false,
                error: true,
                message: conflictMessage,
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        await conn.beginTransaction()
        const [userRes] = await conn.execute(
            "INSERT INTO users (firstName, lastName, email, password, role, gender) VALUES (?, ?, ?, ?, 'Teacher', ?)",
            [firstName.trim(), lastName.trim(), normalizedEmail, hashedPassword, gender]
        )
        const [teacherRes] = await conn.execute("INSERT INTO teachers (userId) VALUES (?)", [userRes.insertId])
        await conn.commit()

        const createdRows = await query(`${TEACHER_SELECT} WHERE t.id = ? LIMIT 1`, [teacherRes.insertId])

        return res.status(201).json({
            success: true,
            message: "Teacher created successfully",
            teacher: serializeTeacherRow(createdRows[0]),
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}
