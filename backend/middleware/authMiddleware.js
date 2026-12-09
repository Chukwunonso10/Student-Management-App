import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import Admin from "../model/AdminModel.js"
import User from "../model/userModel.js"
import { Student } from "../model/studentModel.js"
import { Teacher } from "../model/teacherModel.js"
import { Guardian } from "../model/guardianModel.js"

/**
 * Verifies the Bearer JWT and attaches normalized account details to req.auth.
 * Supports Admin, Teacher, Student, and Guardian accounts.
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
            const adminUser = await Admin.findOne({ email: decoded.email })
            if (adminUser) {
                req.user = adminUser
                req.auth = {
                    id: adminUser._id,
                    email: adminUser.email,
                    firstName: adminUser.firstName,
                    lastName: adminUser.lastName,
                    photo: adminUser.photo || "",
                    role: "Admin"
                }
                return next()
            }
        }

        const user = await User.findOne({ email: decoded.email, isDeleted: false })
        if (!user) {
            return res.status(401).json({ success: false, error: true, message: "Account not found" })
        }

        let profileId = null
        let linkedStudentIds = []
        if (user.role === "Student") {
            const student = await Student.findOne({ user: user._id }).select("_id")
            profileId = student?._id || null
        } else if (user.role === "Teacher") {
            const teacher = await Teacher.findOne({ user: user._id }).select("_id")
            profileId = teacher?._id || null
        } else if (user.role === "Guardian") {
            const guardian = await Guardian.findOne({ user: user._id }).select("_id students")
            profileId = guardian?._id || null
            linkedStudentIds = (guardian?.students || []).map((id) => String(id))
        }

        req.user = user
        req.auth = {
            id: user._id,
            profileId,
            linkedStudentIds,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            photo: "",
            role: user.role
        }
        next()
    } catch (error) {
        return res.status(401).json({ success: false, error: true, message: "Unauthorized: invalid or expired token" })
    }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 */
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.auth || !roles.includes(req.auth.role)) {
            return res.status(403).json({
                success: false,
                error: true,
                message: `Forbidden: requires role ${roles.join(" or ")}`
            })
        }
        next()
    }
}
