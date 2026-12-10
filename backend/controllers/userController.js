import bcrypt from "bcryptjs"
import { query } from "../config/db.js"
import { findEmailConflict } from "../helper.js"

const serializeUser = (user) => ({
    id: String(user.id),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    isActive: Boolean(user.isActive),
    createdAt: user.createdAt,
})

export const createUser = async (req, res, next) => {
    try {
        const { firstName, lastName, email, password, role = "Student" } = req.body || {}
        if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "firstName, lastName, email, and password are required!",
            })
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "password must be at least 8 characters long",
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const conflictMessage = await findEmailConflict(normalizedEmail)
        if (conflictMessage) {
            return res.status(409).json({ success: false, error: true, message: conflictMessage })
        }

        const hashedPassword = await bcrypt.hash(password, 12)
        const result = await query(
            "INSERT INTO users (firstName, lastName, email, password, role) VALUES (?, ?, ?, ?, ?)",
            [firstName.trim(), lastName.trim(), normalizedEmail, hashedPassword, role]
        )

        const rows = await query(
            "SELECT id, firstName, lastName, email, role, isActive, createdAt FROM users WHERE id = ? LIMIT 1",
            [result.insertId]
        )

        return res.status(201).json({
            success: true,
            error: false,
            message: "account created successfully",
            user: serializeUser(rows[0]),
        })
    } catch (error) {
        next(error)
    }
}

export const getUsers = async (req, res, next) => {
    try {
        const users = await query(
            "SELECT id, firstName, lastName, email, role, isActive, createdAt FROM users WHERE isDeleted = 0 ORDER BY createdAt DESC"
        )
        return res.status(200).json({
            success: true,
            error: false,
            count: users.length,
            users: users.map(serializeUser),
        })
    } catch (error) {
        next(error)
    }
}
