import mongoose from "mongoose"

const Enum = ["general", "disciplinary", "academic"]
const Enum1 = ["all", "parents", "teachers", "students"]
const schema = new mongoose.Schema({
   title: {type: String, trim: true, required: true, maxlength: [50, "title can not be more than 50 characters"]},
   description: {type: String, trim: true, required: true, minlength: [3, "description should be more than 3 characters"]},
   category: {type: String, enum: Enum, default: "general"},
   expiresAt: {type: Date},
   targetAudience: {type: String, enum: Enum1, default: "all"}
    
}, { timestamps: true })

export const Announcement = mongoose.model("Announcement", schema)
