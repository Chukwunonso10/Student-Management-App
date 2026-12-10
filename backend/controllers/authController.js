import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import { query } from "../config/db.js"

/**
 * Unified login for Admin, Teacher, Student, and Guardian accounts (MySQL).
 */
export const unifiedLogin = async (req, res, next) => {
    try {
        const { email, password } = req.body || {}
        if (!email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Email and password are required",
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const adminRows = await query(
            "SELECT id, firstName, lastName, email, password, photo, isActive FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1",
            [normalizedEmail]
        )
        if (adminRows.length > 0) {
            const admin = adminRows[0]
            const isMatch = await bcrypt.compare(password, admin.password)
            if (!isMatch) {
                return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
            }

            const token = jwt.sign(
                { id: String(admin.id), email: admin.email, role: "Admin" },
                ENV.JWT_SECRETE,
                { expiresIn: "1d" }
            )

            return res.status(200).json({
                success: true,
                error: false,
                message: "Successfully logged in",
                token,
                user: {
                    id: String(admin.id),
                    firstName: admin.firstName,
                    lastName: admin.lastName,
                    email: admin.email,
                    photo: admin.photo || "",
                    role: "Admin",
                    isActive: Boolean(admin.isActive),
                },
            })
        }

        const userRows = await query(
            "SELECT id, firstName, lastName, email, password, role, isActive FROM users WHERE LOWER(email) = LOWER(?) AND isDeleted = 0 LIMIT 1",
            [normalizedEmail]
        )
        if (userRows.length === 0) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

        const user = userRows[0]
        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

        let profileId = null
        let classId = null
        let linkedStudentIds = []

        if (user.role === "Student") {
            const sRows = await query("SELECT id, classId FROM students WHERE userId = ? LIMIT 1", [user.id])
            if (sRows.length > 0) {
                profileId = String(sRows[0].id)
                classId = sRows[0].classId ? String(sRows[0].classId) : null
            }
        } else if (user.role === "Teacher") {
            const tRows = await query("SELECT id FROM teachers WHERE userId = ? LIMIT 1", [user.id])
            profileId = tRows[0] ? String(tRows[0].id) : null
        } else if (user.role === "Guardian") {
            const gRows = await query("SELECT id FROM guardians WHERE userId = ? LIMIT 1", [user.id])
            if (gRows.length > 0) {
                profileId = String(gRows[0].id)
                const wardRows = await query("SELECT studentId FROM guardian_students WHERE guardianId = ?", [
                    gRows[0].id,
                ])
                linkedStudentIds = wardRows.map((w) => String(w.studentId))
            }
        }

        const token = jwt.sign(
            { id: String(user.id), email: user.email, role: user.role },
            ENV.JWT_SECRETE,
            { expiresIn: "1d" }
        )

        return res.status(200).json({
            success: true,
            error: false,
            message: "Successfully logged in",
            token,
            user: {
                id: String(user.id),
                profileId,
                classId,
                linkedStudentIds,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                photo: "",
                role: user.role,
                isActive: Boolean(user.isActive),
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getCurrentUser = async (req, res, next) => {
    try {
        return res.status(200).json({
            success: true,
            error: false,
            user: req.auth,
        })
    } catch (error) {
        next(error)
    }
}
