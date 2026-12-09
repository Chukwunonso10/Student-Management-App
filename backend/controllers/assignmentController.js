import { Assignment } from "../model/assignmentModel.js"

const serializeAssignment = (a) => ({
    id: a._id,
    name: a.name || a.title,
    title: a.title,
    type: a.type,
    score: a.score,
    submissionType: a.submissionType,
    allowedFileType: a.allowedFileType,
    class: a.class ? { id: a.class._id, className: a.class.className, classCode: a.class.classCode } : null,
    subject: a.subject ? { id: a.subject._id, name: a.subject.name, code: a.subject.code } : null,
    dueDate: a.dueDate,
    instructions: a.instructions || "",
    createdAt: a.createdAt,
})

export const getAssignments = async (req, res, next) => {
    try {
        const { classId = "", type = "", search = "" } = req.query
        const filter = { isActive: true }

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, assignments: [] })
            }
            filter.class = req.auth.classId
        } else if (classId && classId !== "all") {
            filter.class = classId
        }
        if (type && type !== "all") filter.type = type

        const assignments = await Assignment.find(filter)
            .populate("class", "className classCode")
            .populate("subject", "name code")
            .sort({ dueDate: 1, createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = assignments.filter((a) => {
            if (!searchTerm) return true
            return (
                a.title.toLowerCase().includes(searchTerm) ||
                (a.name || "").toLowerCase().includes(searchTerm) ||
                (a.subject?.name || "").toLowerCase().includes(searchTerm)
            )
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            assignments: filtered.map(serializeAssignment),
        })
    } catch (error) {
        next(error)
    }
}

export const createAssignment = async (req, res, next) => {
    try {
        const {
            title,
            type = "Homework",
            score = 100,
            submissionType = "ONLINE_FILE",
            allowedFileType = "pdf",
            classId,
            subjectId,
            dueDate,
            instructions = "",
        } = req.body || {}

        if (!title?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Assignment title is required",
            })
        }

        const shortName = title.trim().slice(0, 30)
        const created = await Assignment.create({
            name: shortName,
            title: title.trim(),
            type,
            score: Number(score) || 100,
            submissionType,
            allowedFileType,
            ...(classId && { class: classId }),
            ...(subjectId && { subject: subjectId }),
            ...(dueDate && { dueDate: new Date(dueDate) }),
            instructions: String(instructions).trim(),
        })

        const populated = await Assignment.findById(created._id)
            .populate("class", "className classCode")
            .populate("subject", "name code")

        return res.status(201).json({
            success: true,
            message: "Assignment created successfully",
            assignment: serializeAssignment(populated),
        })
    } catch (error) {
        next(error)
    }
}
