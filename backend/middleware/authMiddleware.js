import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import { query } from "../config/db.js"

/**
 * Verifies the Bearer JWT and attaches normalized account details to req.auth.
 * Supports Admin, Teacher, Student, and Guardian accounts in MySQL.
 */
export const protect = async (req, res, next) => {
    try {
        const auth = req.headers.authorization
        if (!auth || !auth.startsWith("Bearer ")) {
            return res.status(401).json({ success: false, error: true, message: "Not authorized: token not found" })
        }

        const token = auth.split(" ")[1]
        if (!token) {
            return res.status(401).json({ success: false, error: true, message: "Token not found" })
        }

        const decoded = jwt.verify(token, ENV.JWT_SECRETE)

        if (decoded.role === "Admin" || !decoded.role) {
            const adminRows = await query(
                "SELECT id, firstName, lastName, email, photo, isActive FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1",
                [decoded.email]
            )
            if (adminRows.length > 0) {
                const adminUser = adminRows[0]
                req.user = adminUser
                req.auth = {
                    id: String(adminUser.id),
                    email: adminUser.email,
                    firstName: adminUser.firstName,
                    lastName: adminUser.lastName,
                    photo: adminUser.photo || "",
                    role: "Admin",
                }
                return next()
            }
        }

        const userRows = await query(
            "SELECT id, firstName, lastName, email, role, isActive FROM users WHERE LOWER(email) = LOWER(?) AND isDeleted = 0 LIMIT 1",
            [decoded.email]
        )
        if (userRows.length === 0) {
            return res.status(401).json({ success: false, error: true, message: "Account not found" })
        }

        const user = userRows[0]
        let profileId = null
        let classId = null
        let linkedStudentIds = []
        let wardClassIds = []

        if (user.role === "Student") {
            const stuRows = await query("SELECT id, classId FROM students WHERE userId = ? LIMIT 1", [user.id])
            if (stuRows.length > 0) {
                profileId = String(stuRows[0].id)
                classId = stuRows[0].classId ? String(stuRows[0].classId) : null
            }
        } else if (user.role === "Teacher") {
            const tRows = await query("SELECT id FROM teachers WHERE userId = ? LIMIT 1", [user.id])
            profileId = tRows[0] ? String(tRows[0].id) : null
        } else if (user.role === "Guardian") {
            const gRows = await query("SELECT id FROM guardians WHERE userId = ? LIMIT 1", [user.id])
            if (gRows.length > 0) {
                profileId = String(gRows[0].id)
                const wards = await query(
                    `SELECT s.id, s.classId
                     FROM guardian_students gs
                     JOIN students s ON s.id = gs.studentId
                     WHERE gs.guardianId = ?`,
                    [gRows[0].id]
                )
                linkedStudentIds = wards.map((w) => String(w.id))
                wardClassIds = [...new Set(wards.filter((w) => w.classId).map((w) => String(w.classId)))]
            }
        }

        req.user = user
        req.auth = {
            id: String(user.id),
            profileId,
            classId,
            linkedStudentIds,
            wardClassIds,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            photo: "",
            role: user.role,
        }
        next()
    } catch {
        return res.status(401).json({ success: false, error: true, message: "Unauthorized: invalid or expired token" })
    }
}

export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.auth || !roles.includes(req.auth.role)) {
            return res.status(403).json({
                success: false,
                error: true,
                message: `Forbidden: requires role ${roles.join(" or ")}`,
            })
        }
        next()
    }
}
