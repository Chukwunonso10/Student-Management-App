import bcrypt from "bcryptjs"
import User from "../model/userModel.js"
import { Teacher } from "../model/teacherModel.js"
import { Subject } from "../model/subjectModel.js"

const serializeTeacher = (teacher) => ({
    id: teacher._id,
    userId: teacher.user?._id || null,
    firstName: teacher.user?.firstName || "",
    lastName: teacher.user?.lastName || "",
    email: teacher.user?.email || "",
    isActive: teacher.user?.isActive ?? true,
    class: teacher.classes
        ? {
              id: teacher.classes._id,
              className: teacher.classes.className,
              classCode: teacher.classes.classCode,
          }
        : null,
    createdAt: teacher.createdAt,
})

export const getTeachers = async (req, res, next) => {
    try {
        const { search = "" } = req.query
        const filter = {}

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, teachers: [] })
            }
            const subjects = await Subject.find({ class: req.auth.classId, teacher: { $ne: null } }).select("teacher")
            const subjectTeacherIds = subjects.map((s) => s.teacher)
            filter.$or = [{ classes: req.auth.classId }, { _id: { $in: subjectTeacherIds } }]
        }

        const teachers = await Teacher.find(filter)
            .populate("user", "firstName lastName email isActive isDeleted")
            .populate("classes", "className classCode")
            .sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = teachers.filter((t) => {
            if (!t.user || t.user.isDeleted) return false
            if (!searchTerm) return true
            const fullName = `${t.user.firstName} ${t.user.lastName}`.toLowerCase()
            return fullName.includes(searchTerm) || t.user.email.toLowerCase().includes(searchTerm)
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            teachers: filtered.map(serializeTeacher),
        })
    } catch (error) {
        next(error)
    }
}

export const createTeacher = async (req, res, next) => {
    try {
        const { firstName, lastName, email, password, gender } = req.body || {}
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
        const existing = await User.findOne({ email: normalizedEmail })
        if (existing) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A user with this email already exists",
            })
        }

        const hashedPassword = await bcrypt.hash(password, 12)
        const user = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "Teacher",
            ...(gender && { gender }),
        })

        const teacher = await Teacher.create({ user: user._id })
        const populated = await Teacher.findById(teacher._id)
            .populate("user", "firstName lastName email isActive")
            .populate("classes", "className classCode")

        return res.status(201).json({
            success: true,
            message: "Teacher created successfully",
            teacher: serializeTeacher(populated),
        })
    } catch (error) {
        next(error)
    }
}
