import mongoose from "mongoose"

const schema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    examTitle: { type: String, trim: true, required: true, maxlength: [60, "exam title must be less than 60 characters"] },
    term: { type: String, trim: true, default: "Term 1" },
    score: { type: Number, required: true, min: 0 },
    totalMarks: { type: Number, required: true, min: 1, default: 100 },
    grade: { type: String, enum: ["A", "B", "C", "D", "F"], required: true },
    remarks: { type: String, trim: true, default: "" },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, required: true }
}, { timestamps: true })

schema.index({ student: 1, subject: 1, examTitle: 1 })

export const Result = mongoose.model("Result", schema)
