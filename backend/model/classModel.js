import mongoose from "mongoose"

const schema = new mongoose.Schema({
    className: { type: String, maxlength: [50, "class name cannot be more than 50 characters"], required: true },
    classCode: { type: String, uppercase: true, unique: true, required: true, maxlength: [15, "class code cannot be more than 15 characters"] },
    academicYear: { type: String, maxlength: [10, "academic year must be less than 10 characters"], required: [true, "academic year is required"] },
    coverPhoto: { type: String, maxlength: [200, "cover Photo must be less than 200 characters"], default: "" },
    grade: { type: Number, default: null },
    teachers: [{ type: mongoose.Schema.Types.ObjectId, ref: "Teacher" }],
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
    assignments: [{ type: mongoose.Schema.Types.ObjectId, ref: "Assignment" }],
    exams: [{ type: mongoose.Schema.Types.ObjectId, ref: "Exam" }],
    quizzes: [{ type: mongoose.Schema.Types.ObjectId, ref: "Quiz" }],
    announcements: [{ type: mongoose.Schema.Types.ObjectId, ref: "Announcement" }],
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: "Course" }],
    events: [{ type: mongoose.Schema.Types.ObjectId, ref: "Event" }],
    isActive: { type: Boolean, default: true }
}, { timestamps: true })



export const Class = mongoose.model("Class", schema)
