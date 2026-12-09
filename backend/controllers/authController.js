import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import Admin from "../model/AdminModel.js"
import User from "../model/userModel.js"
import { Student } from "../model/studentModel.js"
import { Teacher } from "../model/teacherModel.js"
import { Guardian } from "../model/guardianModel.js"

/**
 * Unified login for Admin, Teacher, and Student accounts.
 */
export const unifiedLogin = async (req, res, next) => {
    try {
        const { email, password } = req.body || {}
        if (!email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Email and password are required"
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const admin = await Admin.findOne({ email: normalizedEmail }).select("+password")
        if (admin) {
            const isMatch = await bcrypt.compare(password, admin.password)
            if (!isMatch) {
                return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
            }

            const token = jwt.sign(
                { id: admin._id, email: admin.email, role: "Admin" },
                ENV.JWT_SECRETE,
                { expiresIn: "1d" }
            )

            return res.status(200).json({
                success: true,
                error: false,
                message: "Successfully logged in",
                token,
                user: {
                    id: admin._id,
                    firstName: admin.firstName,
                    lastName: admin.lastName,
                    email: admin.email,
                    photo: admin.photo || "",
                    role: "Admin",
                    isActive: admin.isActive
                }
            })
        }

        const user = await User.findOne({ email: normalizedEmail, isDeleted: false }).select("+password")
        if (!user) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

        const isMatch = await bcrypt.compare(password, user.password)
        if (!isMatch) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

        let profileId = null
        let classId = null
        let linkedStudentIds = []
        if (user.role === "Student") {
            const student = await Student.findOne({ user: user._id }).select("_id class")
            profileId = student?._id || null
            classId = student?.class || null
        } else if (user.role === "Teacher") {
            const teacher = await Teacher.findOne({ user: user._id }).select("_id")
            profileId = teacher?._id || null
        } else if (user.role === "Guardian") {
            const guardian = await Guardian.findOne({ user: user._id }).select("_id students")
            profileId = guardian?._id || null
            linkedStudentIds = (guardian?.students || []).map((id) => String(id))
        }

        const token = jwt.sign(
            { id: user._id, email: user.email, role: user.role },
            ENV.JWT_SECRETE,
            { expiresIn: "1d" }
        )

        return res.status(200).json({
            success: true,
            error: false,
            message: "Successfully logged in",
            token,
            user: {
                id: user._id,
                profileId,
                classId,
                linkedStudentIds,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                photo: "",
                role: user.role,
                isActive: user.isActive
            }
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
            user: req.auth
        })
    } catch (error) {
        next(error)
    }
}
