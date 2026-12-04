import mongoose from "mongoose"

const schema = new mongoose.Schema({
    title: { type: String, trim: true, maxlength: [50, "exam title must be less than 50 characters"] },
    subject: { type: String, trim: true, required: true },
    examType: { type: String, enum: ["Mid", "Final", "Quiz", "Others"], default: "Others" },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    teachers: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student" },
    ExamDate: { type: Date, required: true },
    startTime: { type: String, required: true, trim:true},
    endTime: { type: String, required: true, trim: true},
    duration: {type: Number, min: 1, required: true},
    totalMark: {type: Number, required: true, min: 0},
    passMark: {type: Number, required: true, min:0},
    status: {type: String, enum: ["Completed", "Ongoing", "Scheduled", "Cancelled"], default: "Scheduled"},
    instruction: {type: String, trim: true, default: ""},
    isActive: {type:Boolean, default: true}

}, { timestamps: true })

export const Exam = mongoose.model("Exam", schema)
