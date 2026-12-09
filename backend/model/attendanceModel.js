import mongoose from "mongoose"

const schema = new mongoose.Schema({
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: "Lesson", default: null },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    status: { type: String, enum: ["Present", "Absent", "Late", "Excused"], default: "Absent" },
    note: { type: String, maxlength: [100, "notes cannot exceed 100 characters"], trim: true, default: "" },
    markedBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    markedAt: { type: Date, default: Date.now, required: true },
    date: { type: Date, required: true }
}, { timestamps: true })

schema.index({ class: 1, student: 1, date: 1 }, { unique: true })
schema.index({ class: 1, date: -1 })
schema.index({ student: 1, date: -1 })

export const Attendance = mongoose.model("Attendance", schema)
