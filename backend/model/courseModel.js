import mongoose from "mongoose"
const Enum = ["Elective", "Optional", "Core"]
const schema = new mongoose.Schema({
   courseName: {type: String, maxlength: [50, "course name must be less than 50 characters"]},
   courseCode: {type: String, uppercase: true, unique:true, required:true, maxlength: [10, "course code must be less than 10 characters"]},
   courseType: {type: String, enum: Enum, default: "Core"},
   courseStatus: {type: String, enum:["Active", "Inactive"], default: "Active"},
   courseTeachers: [{type: mongoose.Schema.Types.ObjectId, ref: "Teacher"}],
   courseStudents: [{type: mongoose.Schema.Types.ObjectId, ref: "Student"}],
   courseClass: [{type: mongoose.Schema.Types.ObjectId, ref: "Class"}],
   courseSubject: [{type: mongoose.Schema.Types.ObjectId, ref: "Subject"}],
   courseAssignment: [{type: mongoose.Schema.Types.ObjectId, ref: "Assignment"}],
   courseQuizzes: [{type: mongoose.Schema.Types.ObjectId, ref: "Quiz"}],
   courseExams: [{type: mongoose.Schema.Types.ObjectId, ref: "Exam"}],
    
}, { timestamps: true })

export const Course= mongoose.model("Course", schema)
