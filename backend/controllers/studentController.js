import bcrypt from "bcryptjs"
import { getPool, query } from "../config/db.js"
import { findEmailConflict } from "../helper.js"

const serializeStudentRow = (row) => ({
    id: String(row.id),
    userId: row.userId ? String(row.userId) : null,
    firstName: row.firstName || "",
    lastName: row.lastName || "",
    email: row.email || "",
    gender: row.gender || "Others",
    isActive: Boolean(row.isActive),
    photo: row.photo || "",
    emergencyContacts: row.emergencyContacts || "",
    class: row.classId
        ? {
              id: String(row.classId),
              className: row.className,
              classCode: row.classCode,
              academicYear: row.academicYear,
          }
        : null,
    createdAt: row.createdAt,
})

const STUDENT_SELECT = `
    SELECT s.id, s.userId, s.photo, s.emergencyContacts, s.classId, s.createdAt,
           u.firstName, u.lastName, u.email, u.gender, u.isActive, u.isDeleted,
           c.className, c.classCode, c.academicYear
    FROM students s
    JOIN users u ON u.id = s.userId
    LEFT JOIN classes c ON c.id = s.classId
`

export const getStudents = async (req, res, next) => {
    try {
        const { search = "", classId = "", status = "" } = req.query
        const where = ["u.isDeleted = 0"]
        const params = []

        if (req.auth?.role === "Guardian") {
            const linkedIds = req.auth.linkedStudentIds || []
            if (linkedIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, students: [] })
            }
            const placeholders = linkedIds.map(() => "?").join(",")
            where.push(`s.id IN (${placeholders})`)
            params.push(...linkedIds)
        }

        if (classId && classId !== "all") {
            where.push("s.classId = ?")
            params.push(classId)
        }

        if (status === "active") where.push("u.isActive = 1")
        if (status === "inactive") where.push("u.isActive = 0")

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push(
                "(CONCAT(u.firstName, ' ', u.lastName) LIKE ? OR u.email LIKE ? OR CAST(s.id AS CHAR) LIKE ? OR COALESCE(c.className, '') LIKE ?)"
            )
            params.push(like, like, like, like)
        }

        const rows = await query(
            `${STUDENT_SELECT} WHERE ${where.join(" AND ")} ORDER BY s.createdAt DESC`,
            params
        )

        return res.status(200).json({
            success: true,
            count: rows.length,
            students: rows.map(serializeStudentRow),
        })
    } catch (error) {
        next(error)
    }
}

export const createStudent = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const { firstName, lastName, email, password, gender = "Others", emergencyContacts = "", classId } =
            req.body || {}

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

        let targetClass = null
        if (classId) {
            const classRows = await query("SELECT id, academicYear FROM classes WHERE id = ? LIMIT 1", [classId])
            if (classRows.length === 0) {
                return res.status(404).json({ success: false, error: true, message: "Selected class not found" })
            }
            targetClass = classRows[0]
        }

        const hashedPassword = await bcrypt.hash(password, 12)

        await conn.beginTransaction()
        const [userResult] = await conn.execute(
            "INSERT INTO users (firstName, lastName, email, password, role, gender) VALUES (?, ?, ?, ?, 'Student', ?)",
            [firstName.trim(), lastName.trim(), normalizedEmail, hashedPassword, gender]
        )

        const [stuResult] = await conn.execute(
            "INSERT INTO students (userId, emergencyContacts, classId) VALUES (?, ?, ?)",
            [userResult.insertId, emergencyContacts.trim(), targetClass ? targetClass.id : null]
        )

        if (targetClass) {
            await conn.execute(
                `INSERT INTO enrollments (studentId, classId, academicYear, status)
                 VALUES (?, ?, ?, 'Active')
                 ON DUPLICATE KEY UPDATE academicYear = VALUES(academicYear), status = 'Active'`,
                [stuResult.insertId, targetClass.id, targetClass.academicYear]
            )
        }
        await conn.commit()

        const createdRows = await query(`${STUDENT_SELECT} WHERE s.id = ? LIMIT 1`, [stuResult.insertId])

        return res.status(201).json({
            success: true,
            message: "Student created successfully",
            student: serializeStudentRow(createdRows[0]),
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}

export const assignStudentClass = async (req, res, next) => {
    try {
        const { id } = req.params
        const { classId } = req.body || {}

        if (!classId) {
            return res.status(400).json({ success: false, error: true, message: "classId is required" })
        }

        const [stuRows, classRows] = await Promise.all([
            query("SELECT id FROM students WHERE id = ? LIMIT 1", [id]),
            query("SELECT id, className, academicYear FROM classes WHERE id = ? LIMIT 1", [classId]),
        ])

        if (stuRows.length === 0) {
            return res.status(404).json({ success: false, error: true, message: "Student not found" })
        }
        if (classRows.length === 0) {
            return res.status(404).json({ success: false, error: true, message: "Class not found" })
        }

        const targetClass = classRows[0]
        await query("UPDATE students SET classId = ? WHERE id = ?", [targetClass.id, id])
        await query(
            `INSERT INTO enrollments (studentId, classId, academicYear, status)
             VALUES (?, ?, ?, 'Active')
             ON DUPLICATE KEY UPDATE academicYear = VALUES(academicYear), status = 'Active'`,
            [id, targetClass.id, targetClass.academicYear]
        )

        const updatedRows = await query(`${STUDENT_SELECT} WHERE s.id = ? LIMIT 1`, [id])

        return res.status(200).json({
            success: true,
            message: `Assigned student to ${targetClass.className}`,
            student: serializeStudentRow(updatedRows[0]),
        })
    } catch (error) {
        next(error)
    }
}
