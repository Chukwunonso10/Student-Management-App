import mongoose from "mongoose"

const schema = new mongoose.Schema({
    name: {type: String, maxlength: [30, "assignment name must be less than 30 characters"]},
    title: {type:String},
    type: {type: String, enum: ["Homework", "project", "lab", "quiz", "Essay", "Group Work"]},
    score: {type: Number, min: 0, max: 100, default: 0},
    submissionType: {type: String, enum: ["ONLINE_FILE", "ONLINE_TEXT", "EXTERNAL_URL", "IN_PERSON"]},
    allowedFileType: {type: String, enum: ["pdf", "docx", "zip"]},
    coverImage: {type: String, maxlength: [200, "coverImage must be less than 200 characters"]},
    isActive: {type: Boolean, default: true},

    
}, { timestamps: true })

export const Assignment = mongoose.model("Assignment", schema)
