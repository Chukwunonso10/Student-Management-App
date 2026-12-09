import mongoose from "mongoose"

const schema = new mongoose.Schema({
    name: { type: String, trim: true, maxlength: [30, "assignment name must be less than 30 characters"] },
    title: { type: String, trim: true, required: true },
    type: { type: String, enum: ["Homework", "project", "lab", "quiz", "Essay", "Group Work"], default: "Homework" },
    score: { type: Number, min: 0, max: 100, default: 100 },
    submissionType: { type: String, enum: ["ONLINE_FILE", "ONLINE_TEXT", "EXTERNAL_URL", "IN_PERSON"], default: "ONLINE_FILE" },
    allowedFileType: { type: String, enum: ["pdf", "docx", "zip"], default: "pdf" },
    coverImage: { type: String, maxlength: [200, "coverImage must be less than 200 characters"], default: "" },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", default: null },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", default: null },
    dueDate: { type: Date, default: null },
    instructions: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
}, { timestamps: true })

export const Assignment = mongoose.model("Assignment", schema)
