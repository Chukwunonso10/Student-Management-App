import { Course } from "../model/courseModel.js"

const serializeCourse = (c) => ({
    id: c._id,
    courseName: c.courseName || "",
    courseCode: c.courseCode,
    courseType: c.courseType || "Core",
    courseStatus: c.courseStatus || "Active",
    classes: (c.courseClass || []).map((cl) => ({
        id: cl._id,
        className: cl.className,
        classCode: cl.classCode,
    })),
    subjects: (c.courseSubject || []).map((sub) => ({
        id: sub._id,
        name: sub.name,
        code: sub.code,
    })),
    teachers: (c.courseTeachers || []).map((t) => ({
        id: t._id,
        name: t.user ? `${t.user.firstName} ${t.user.lastName}` : "Teacher",
    })),
    studentCount: c.courseStudents?.length || 0,
    createdAt: c.createdAt,
})

export const getCourses = async (req, res, next) => {
    try {
        const { status = "", type = "", search = "" } = req.query
        const filter = {}

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, courses: [] })
            }
            filter.courseClass = req.auth.classId
        }

        if (status && status !== "all") filter.courseStatus = status
        if (type && type !== "all") filter.courseType = type

        const courses = await Course.find(filter)
            .populate("courseClass", "className classCode")
            .populate("courseSubject", "name code")
            .populate({ path: "courseTeachers", populate: { path: "user", select: "firstName lastName" } })
            .sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = courses.filter((c) => {
            if (!searchTerm) return true
            return (
                (c.courseName || "").toLowerCase().includes(searchTerm) ||
                c.courseCode.toLowerCase().includes(searchTerm)
            )
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            courses: filtered.map(serializeCourse),
        })
    } catch (error) {
        next(error)
    }
}

export const createCourse = async (req, res, next) => {
    try {
        const {
            courseName,
            courseCode,
            courseType = "Core",
            courseStatus = "Active",
            classIds = [],
            subjectIds = [],
            teacherIds = [],
        } = req.body || {}

        if (!courseName?.trim() || !courseCode?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "courseName and courseCode are required",
            })
        }

        const normalizedCode = courseCode.trim().toUpperCase()
        const existing = await Course.findOne({ courseCode: normalizedCode })
        if (existing) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A course with this code already exists",
            })
        }

        const created = await Course.create({
            courseName: courseName.trim(),
            courseCode: normalizedCode,
            courseType,
            courseStatus,
            courseClass: Array.isArray(classIds) ? classIds.filter(Boolean) : [],
            courseSubject: Array.isArray(subjectIds) ? subjectIds.filter(Boolean) : [],
            courseTeachers: Array.isArray(teacherIds) ? teacherIds.filter(Boolean) : [],
        })

        const populated = await Course.findById(created._id)
            .populate("courseClass", "className classCode")
            .populate("courseSubject", "name code")
            .populate({ path: "courseTeachers", populate: { path: "user", select: "firstName lastName" } })

        return res.status(201).json({
            success: true,
            message: "Course created successfully",
            course: serializeCourse(populated),
        })
    } catch (error) {
        next(error)
    }
}
