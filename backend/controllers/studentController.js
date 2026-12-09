import bcrypt from "bcryptjs"
import User from "../model/userModel.js"
import { Student } from "../model/studentModel.js"
import { Class } from "../model/classModel.js"
import { Enrollment } from "../model/enrollmentModel.js"

const serializeStudent = (student) => ({
    id: student._id,
    userId: student.user?._id || null,
    firstName: student.user?.firstName || "",
    lastName: student.user?.lastName || "",
    email: student.user?.email || "",
    gender: student.user?.gender || "Others",
    isActive: student.user?.isActive ?? true,
    photo: student.photo || "",
    emergencyContacts: student.emergencyContacts || "",
    class: student.class
        ? {
              id: student.class._id,
              className: student.class.className,
              classCode: student.class.classCode,
              academicYear: student.class.academicYear,
          }
        : null,
    createdAt: student.createdAt,
})

/**
 * List students with optional search (name/email), classId, and status filtering.
 */
export const getStudents = async (req, res, next) => {
    try {
        const { search = "", classId = "", status = "" } = req.query
        const filter = {}

        if (req.auth?.role === "Guardian") {
            filter._id = { $in: req.auth.linkedStudentIds || [] }
        }

        if (classId && classId !== "all") {
            filter.class = classId
        }

        const students = await Student.find(filter)
            .populate("user", "firstName lastName email gender isActive isDeleted")
            .populate("class", "className classCode academicYear")
            .sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()

        const filtered = students.filter((s) => {
            if (!s.user || s.user.isDeleted) return false
            if (status === "active" && !s.user.isActive) return false
            if (status === "inactive" && s.user.isActive) return false
            if (!searchTerm) return true

            const fullName = `${s.user.firstName} ${s.user.lastName}`.toLowerCase()
            const emailMatch = s.user.email.toLowerCase().includes(searchTerm)
            const idMatch = String(s._id).toLowerCase().includes(searchTerm)
            const classMatch = s.class?.className?.toLowerCase().includes(searchTerm)
            return fullName.includes(searchTerm) || emailMatch || idMatch || Boolean(classMatch)
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            students: filtered.map(serializeStudent),
        })
    } catch (error) {
        next(error)
    }
}

/**
 * Create a new student account + profile, and optionally enroll into a class.
 */
export const createStudent = async (req, res, next) => {
    try {
        const { firstName, lastName, email, password, gender, emergencyContacts, classId } = req.body || {}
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

        let targetClass = null
        if (classId) {
            targetClass = await Class.findById(classId)
            if (!targetClass) {
                return res.status(404).json({ success: false, error: true, message: "Selected class not found" })
            }
        }

        const hashedPassword = await bcrypt.hash(password, 12)
        const user = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "Student",
            ...(gender && { gender }),
        })

        const student = await Student.create({
            user: user._id,
            emergencyContacts: emergencyContacts?.trim() || "",
            ...(targetClass && { class: targetClass._id }),
        })

        if (targetClass) {
            await Class.findByIdAndUpdate(targetClass._id, { $addToSet: { students: student._id } })
            await Enrollment.findOneAndUpdate(
                { student: student._id, class: targetClass._id },
                { academicYear: targetClass.academicYear, status: "Active" },
                { upsert: true, new: true }
            )
        }

        const populated = await Student.findById(student._id)
            .populate("user", "firstName lastName email gender isActive")
            .populate("class", "className classCode academicYear")

        return res.status(201).json({
            success: true,
            message: "Student created successfully",
            student: serializeStudent(populated),
        })
    } catch (error) {
        next(error)
    }
}

/**
 * Assign or reassign a student to a class and record their enrollment.
 */
export const assignStudentClass = async (req, res, next) => {
    try {
        const { id } = req.params
        const { classId } = req.body || {}

        if (!classId) {
            return res.status(400).json({ success: false, error: true, message: "classId is required" })
        }

        const [student, targetClass] = await Promise.all([
            Student.findById(id),
            Class.findById(classId),
        ])

        if (!student) {
            return res.status(404).json({ success: false, error: true, message: "Student not found" })
        }
        if (!targetClass) {
            return res.status(404).json({ success: false, error: true, message: "Class not found" })
        }

        if (student.class && String(student.class) !== String(targetClass._id)) {
            await Class.findByIdAndUpdate(student.class, { $pull: { students: student._id } })
        }

        student.class = targetClass._id
        await student.save()

        await Class.findByIdAndUpdate(targetClass._id, { $addToSet: { students: student._id } })
        await Enrollment.findOneAndUpdate(
            { student: student._id, class: targetClass._id },
            { academicYear: targetClass.academicYear, status: "Active" },
            { upsert: true, new: true }
        )

        const populated = await Student.findById(student._id)
            .populate("user", "firstName lastName email gender isActive")
            .populate("class", "className classCode academicYear")

        return res.status(200).json({
            success: true,
            message: `Assigned student to ${targetClass.className}`,
            student: serializeStudent(populated),
        })
    } catch (error) {
        next(error)
    }
}
