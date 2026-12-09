import { Class } from "../model/classModel.js"
import { Subject } from "../model/subjectModel.js"
import { Result } from "../model/resultModel.js"
import { Student } from "../model/studentModel.js"
import { Teacher } from "../model/teacherModel.js"
import { Guardian } from "../model/guardianModel.js"
import { Course } from "../model/courseModel.js"
import { Exam } from "../model/examModel.js"
import { Assignment } from "../model/assignmentModel.js"
import { Announcement } from "../model/announcementModel.js"
import { Event } from "../model/eventModel.js"

function computeGrade(score, totalMarks) {
    const pct = (score / totalMarks) * 100
    if (pct >= 80) return "A"
    if (pct >= 70) return "B"
    if (pct >= 60) return "C"
    if (pct >= 50) return "D"
    return "F"
}

export const getClasses = async (req, res, next) => {
    try {
        const filter = { isActive: true }

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, classes: [] })
            }
            filter._id = req.auth.classId
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, classes: [] })
            }
            filter._id = { $in: wardClassIds }
        }

        const classes = await Class.find(filter)
            .populate({ path: "teachers", populate: { path: "user", select: "firstName lastName email" } })
            .sort({ createdAt: -1 })

        const data = classes.map((c) => ({
            id: c._id,
            className: c.className,
            classCode: c.classCode,
            academicYear: c.academicYear,
            grade: c.grade,
            studentCount: c.students?.length || 0,
            teachers: (c.teachers || []).map((t) => ({
                id: t._id,
                name: t.user ? `${t.user.firstName} ${t.user.lastName}` : "Assigned Teacher",
            })),
            createdAt: c.createdAt,
        }))

        return res.status(200).json({ success: true, count: data.length, classes: data })
    } catch (error) {
        next(error)
    }
}

export const createClass = async (req, res, next) => {
    try {
        const { className, classCode, academicYear, grade, teacherId } = req.body || {}
        if (!className?.trim() || !classCode?.trim() || !academicYear?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "className, classCode, and academicYear are required",
            })
        }

        const existing = await Class.findOne({ classCode: classCode.trim().toUpperCase() })
        if (existing) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A class with this code already exists",
            })
        }

        const created = await Class.create({
            className: className.trim(),
            classCode: classCode.trim().toUpperCase(),
            academicYear: academicYear.trim(),
            ...(grade !== undefined && grade !== "" && { grade: Number(grade) }),
            ...(teacherId && { teachers: [teacherId] }),
        })

        if (teacherId) {
            await Teacher.findByIdAndUpdate(teacherId, { classes: created._id })
        }

        return res.status(201).json({
            success: true,
            message: "Class created successfully",
            classItem: {
                id: created._id,
                className: created.className,
                classCode: created.classCode,
                academicYear: created.academicYear,
                grade: created.grade,
                studentCount: 0,
                teachers: [],
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getSubjects = async (req, res, next) => {
    try {
        const { classId = "" } = req.query
        const filter = { isActive: true }

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, subjects: [] })
            }
            filter.class = req.auth.classId
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, subjects: [] })
            }
            filter.class = { $in: wardClassIds }
        } else if (classId && classId !== "all") {
            filter.class = classId
        }

        const subjects = await Subject.find(filter)
            .populate("class", "className classCode")
            .populate({ path: "teacher", populate: { path: "user", select: "firstName lastName" } })
            .sort({ createdAt: -1 })

        const data = subjects.map((s) => ({
            id: s._id,
            name: s.name,
            code: s.code,
            class: s.class
                ? { id: s.class._id, className: s.class.className, classCode: s.class.classCode }
                : null,
            teacher: s.teacher?.user
                ? { id: s.teacher._id, name: `${s.teacher.user.firstName} ${s.teacher.user.lastName}` }
                : null,
        }))

        return res.status(200).json({ success: true, count: data.length, subjects: data })
    } catch (error) {
        next(error)
    }
}

export const createSubject = async (req, res, next) => {
    try {
        const { name, code, classId, teacherId } = req.body || {}
        if (!name?.trim() || !code?.trim() || !classId) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "name, code, and classId are required",
            })
        }

        const existing = await Subject.findOne({ code: code.trim().toUpperCase() })
        if (existing) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A subject with this code already exists",
            })
        }

        const created = await Subject.create({
            name: name.trim(),
            code: code.trim().toUpperCase(),
            class: classId,
            ...(teacherId && { teacher: teacherId }),
        })

        const populated = await Subject.findById(created._id)
            .populate("class", "className classCode")
            .populate({ path: "teacher", populate: { path: "user", select: "firstName lastName" } })

        return res.status(201).json({
            success: true,
            message: "Subject created successfully",
            subject: {
                id: populated._id,
                name: populated.name,
                code: populated.code,
                class: populated.class
                    ? { id: populated.class._id, className: populated.class.className, classCode: populated.class.classCode }
                    : null,
                teacher: populated.teacher?.user
                    ? { id: populated.teacher._id, name: `${populated.teacher.user.firstName} ${populated.teacher.user.lastName}` }
                    : null,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getResults = async (req, res, next) => {
    try {
        const { classId = "", subjectId = "", search = "" } = req.query
        const filter = {}

        if (req.auth.role === "Student") {
            if (!req.auth.profileId) {
                return res.status(200).json({ success: true, count: 0, results: [] })
            }
            filter.student = req.auth.profileId
        } else if (req.auth.role === "Guardian") {
            const linkedIds = req.auth.linkedStudentIds || []
            if (linkedIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, results: [] })
            }
            filter.student = { $in: linkedIds }
        }

        if (classId && classId !== "all") filter.class = classId
        if (subjectId && subjectId !== "all") filter.subject = subjectId

        const results = await Result.find(filter)
            .populate({ path: "student", populate: { path: "user", select: "firstName lastName email" } })
            .populate("class", "className classCode")
            .populate("subject", "name code")
            .sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const mapped = results
            .filter((r) => {
                if (!searchTerm) return true
                const studentName = r.student?.user
                    ? `${r.student.user.firstName} ${r.student.user.lastName}`.toLowerCase()
                    : ""
                const examMatch = r.examTitle.toLowerCase().includes(searchTerm)
                const subjectMatch = r.subject?.name?.toLowerCase().includes(searchTerm)
                return studentName.includes(searchTerm) || examMatch || Boolean(subjectMatch)
            })
            .map((r) => ({
                id: r._id,
                examTitle: r.examTitle,
                term: r.term,
                score: r.score,
                totalMarks: r.totalMarks,
                grade: r.grade,
                remarks: r.remarks,
                student: r.student?.user
                    ? {
                          id: r.student._id,
                          name: `${r.student.user.firstName} ${r.student.user.lastName}`,
                          email: r.student.user.email,
                      }
                    : null,
                class: r.class ? { id: r.class._id, className: r.class.className, classCode: r.class.classCode } : null,
                subject: r.subject ? { id: r.subject._id, name: r.subject.name, code: r.subject.code } : null,
                createdAt: r.createdAt,
            }))

        return res.status(200).json({ success: true, count: mapped.length, results: mapped })
    } catch (error) {
        next(error)
    }
}

export const createResult = async (req, res, next) => {
    try {
        const { studentId, classId, subjectId, examTitle, term, score, totalMarks = 100, remarks = "" } = req.body || {}
        if (!studentId || !classId || !subjectId || !examTitle?.trim() || score === undefined || score === "") {
            return res.status(400).json({
                success: false,
                error: true,
                message: "studentId, classId, subjectId, examTitle, and score are required",
            })
        }

        const numericScore = Number(score)
        const numericTotal = Number(totalMarks) || 100
        if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > numericTotal) {
            return res.status(400).json({
                success: false,
                error: true,
                message: `Score must be between 0 and ${numericTotal}`,
            })
        }

        const grade = computeGrade(numericScore, numericTotal)

        const created = await Result.create({
            student: studentId,
            class: classId,
            subject: subjectId,
            examTitle: examTitle.trim(),
            term: term?.trim() || "Term 1",
            score: numericScore,
            totalMarks: numericTotal,
            grade,
            remarks: remarks.trim(),
            recordedBy: req.auth.id,
        })

        const populated = await Result.findById(created._id)
            .populate({ path: "student", populate: { path: "user", select: "firstName lastName email" } })
            .populate("class", "className classCode")
            .populate("subject", "name code")

        return res.status(201).json({
            success: true,
            message: "Result recorded successfully",
            result: {
                id: populated._id,
                examTitle: populated.examTitle,
                term: populated.term,
                score: populated.score,
                totalMarks: populated.totalMarks,
                grade: populated.grade,
                remarks: populated.remarks,
                student: populated.student?.user
                    ? {
                          id: populated.student._id,
                          name: `${populated.student.user.firstName} ${populated.student.user.lastName}`,
                          email: populated.student.user.email,
                      }
                    : null,
                class: populated.class
                    ? { id: populated.class._id, className: populated.class.className, classCode: populated.class.classCode }
                    : null,
                subject: populated.subject
                    ? { id: populated.subject._id, name: populated.subject.name, code: populated.subject.code }
                    : null,
                createdAt: populated.createdAt,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getDashboardOverview = async (req, res, next) => {
    try {
        const isStudent = req.auth.role === "Student"
        const isGuardian = req.auth.role === "Guardian"

        let resultFilter = {}
        let classFilter = { isActive: true }
        let subjectFilter = { isActive: true }
        let courseFilter = { courseStatus: "Active" }
        let examFilter = { isActive: true }
        let assignmentFilter = { isActive: true }

        if (isStudent) {
            resultFilter = req.auth.profileId ? { student: req.auth.profileId } : { _id: null }
            const scopedClass = req.auth.classId || null
            classFilter = scopedClass ? { isActive: true, _id: scopedClass } : { _id: null }
            subjectFilter = scopedClass ? { isActive: true, class: scopedClass } : { _id: null }
            courseFilter = scopedClass ? { courseStatus: "Active", courseClass: scopedClass } : { _id: null }
            examFilter = scopedClass ? { isActive: true, class: scopedClass } : { _id: null }
            assignmentFilter = scopedClass ? { isActive: true, class: scopedClass } : { _id: null }
        } else if (isGuardian) {
            const linkedIds = req.auth.linkedStudentIds || []
            const wardClassIds = req.auth.wardClassIds || []
            resultFilter = linkedIds.length > 0 ? { student: { $in: linkedIds } } : { _id: null }
            classFilter = wardClassIds.length > 0 ? { isActive: true, _id: { $in: wardClassIds } } : { _id: null }
            subjectFilter = wardClassIds.length > 0 ? { isActive: true, class: { $in: wardClassIds } } : { _id: null }
            courseFilter = wardClassIds.length > 0 ? { courseStatus: "Active", courseClass: { $in: wardClassIds } } : { _id: null }
            examFilter = wardClassIds.length > 0 ? { isActive: true, class: { $in: wardClassIds } } : { _id: null }
            assignmentFilter = wardClassIds.length > 0 ? { isActive: true, class: { $in: wardClassIds } } : { _id: null }
        }

        const [
            studentCount,
            teacherCount,
            guardianCount,
            classCount,
            subjectCount,
            courseCount,
            examCount,
            assignmentCount,
            announcementCount,
            eventCount,
            results,
        ] = await Promise.all([
            isStudent
                ? Promise.resolve(1)
                : isGuardian
                  ? Promise.resolve((req.auth.linkedStudentIds || []).length)
                  : Student.countDocuments(),
            Teacher.countDocuments(),
            Guardian.countDocuments(),
            Class.countDocuments(classFilter),
            Subject.countDocuments(subjectFilter),
            Course.countDocuments(courseFilter),
            Exam.countDocuments(examFilter),
            Assignment.countDocuments(assignmentFilter),
            Announcement.countDocuments(),
            Event.countDocuments(),
            Result.find(resultFilter)
                .populate({ path: "student", populate: { path: "user", select: "firstName lastName" } })
                .populate("subject", "name code")
                .populate("class", "className")
                .sort({ createdAt: -1 })
                .limit(5),
        ])

        const allScopedResults = await Result.find(resultFilter).select("score totalMarks grade")

        const passCount = allScopedResults.filter((r) => r.grade !== "F").length
        const avgPct =
            allScopedResults.length > 0
                ? Math.round(
                      allScopedResults.reduce((acc, r) => acc + (r.score / r.totalMarks) * 100, 0) /
                          allScopedResults.length
                  )
                : 0
        const passRate = allScopedResults.length > 0 ? Math.round((passCount / allScopedResults.length) * 100) : 0

        return res.status(200).json({
            success: true,
            role: req.auth.role,
            stats: {
                studentCount,
                teacherCount,
                guardianCount,
                classCount,
                subjectCount,
                courseCount,
                examCount,
                assignmentCount,
                announcementCount,
                eventCount,
                resultCount: allScopedResults.length,
                avgPercentage: avgPct,
                passRate,
            },
            recentResults: results.map((r) => ({
                id: r._id,
                examTitle: r.examTitle,
                score: r.score,
                totalMarks: r.totalMarks,
                grade: r.grade,
                studentName: r.student?.user ? `${r.student.user.firstName} ${r.student.user.lastName}` : "Student",
                subjectName: r.subject?.name || "Subject",
                className: r.class?.className || "Class",
            })),
        })
    } catch (error) {
        next(error)
    }
}
