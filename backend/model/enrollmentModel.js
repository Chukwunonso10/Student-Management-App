import mongoose from "mongoose"

const schema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    academicYear: { type: String, trim: true, default: "2026" },
    status: { type: String, enum: ["Active", "Completed", "Dropped"], default: "Active" }
}, { timestamps: true })

schema.index({ student: 1, class: 1 }, { unique: true })

export const Enrollment = mongoose.model("Enrollment", schema)
