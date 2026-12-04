import mongoose from "mongoose"

const schema = new mongoose.Schema({
    name: { type: String, trim: true, required: true, maxlength: [60, "subject name must be less than 60 characters"] },
    code: { type: String, trim: true, uppercase: true, unique: true, required: true, maxlength: [15, "subject code must be less than 15 characters"] },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
    isActive: { type: Boolean, default: true }
}, { timestamps: true })

export const Subject = mongoose.model("Subject", schema)
