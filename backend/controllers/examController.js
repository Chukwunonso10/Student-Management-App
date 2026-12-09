import { Exam } from "../model/examModel.js"

const serializeExam = (e) => ({
    id: e._id,
    title: e.title || "",
    subject: e.subject,
    examType: e.examType || "Others",
    class: e.class ? { id: e.class._id, className: e.class.className, classCode: e.class.classCode } : null,
    teacher: e.teachers?.user
        ? { id: e.teachers._id, name: `${e.teachers.user.firstName} ${e.teachers.user.lastName}` }
        : null,
    examDate: e.ExamDate,
    startTime: e.startTime,
    endTime: e.endTime,
    duration: e.duration,
    totalMark: e.totalMark,
    passMark: e.passMark,
    status: e.status,
    instruction: e.instruction || "",
    createdAt: e.createdAt,
})

export const getExams = async (req, res, next) => {
    try {
        const { classId = "", status = "", search = "" } = req.query
        const filter = { isActive: true }

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, exams: [] })
            }
            filter.class = req.auth.classId
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, exams: [] })
            }
            filter.class = { $in: wardClassIds }
        } else if (classId && classId !== "all") {
            filter.class = classId
        }
        if (status && status !== "all") filter.status = status

        const exams = await Exam.find(filter)
            .populate("class", "className classCode")
            .populate({ path: "teachers", populate: { path: "user", select: "firstName lastName" } })
            .sort({ ExamDate: 1, createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = exams.filter((e) => {
            if (!searchTerm) return true
            return (
                (e.title || "").toLowerCase().includes(searchTerm) ||
                e.subject.toLowerCase().includes(searchTerm)
            )
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            exams: filtered.map(serializeExam),
        })
    } catch (error) {
        next(error)
    }
}

export const createExam = async (req, res, next) => {
    try {
        const {
            title,
            subject,
            examType = "Mid",
            classId,
            teacherId,
            examDate,
            startTime,
            endTime,
            duration,
            totalMark = 100,
            passMark = 50,
            status = "Scheduled",
            instruction = "",
        } = req.body || {}

        if (!title?.trim() || !subject?.trim() || !classId || !examDate || !startTime || !endTime || !duration) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "title, subject, classId, examDate, startTime, endTime, and duration are required",
            })
        }

        const created = await Exam.create({
            title: title.trim(),
            subject: subject.trim(),
            examType,
            class: classId,
            ...(teacherId && { teachers: teacherId }),
            ExamDate: new Date(examDate),
            startTime: String(startTime).trim(),
            endTime: String(endTime).trim(),
            duration: Number(duration),
            totalMark: Number(totalMark),
            passMark: Number(passMark),
            status,
            instruction: String(instruction).trim(),
        })

        const populated = await Exam.findById(created._id)
            .populate("class", "className classCode")
            .populate({ path: "teachers", populate: { path: "user", select: "firstName lastName" } })

        return res.status(201).json({
            success: true,
            message: "Exam scheduled successfully",
            exam: serializeExam(populated),
        })
    } catch (error) {
        next(error)
    }
}

export const updateExamStatus = async (req, res, next) => {
    try {
        const { id } = req.params
        const { status } = req.body || {}

        const allowed = ["Completed", "Ongoing", "Scheduled", "Cancelled"]
        if (!allowed.includes(status)) {
            return res.status(400).json({
                success: false,
                error: true,
                message: `Status must be one of: ${allowed.join(", ")}`,
            })
        }

        const updated = await Exam.findByIdAndUpdate(id, { status }, { new: true })
            .populate("class", "className classCode")
            .populate({ path: "teachers", populate: { path: "user", select: "firstName lastName" } })

        if (!updated) {
            return res.status(404).json({ success: false, error: true, message: "Exam not found" })
        }

        return res.status(200).json({
            success: true,
            message: `Exam marked as ${status}`,
            exam: serializeExam(updated),
        })
    } catch (error) {
        next(error)
    }
}
