import mongoose from "mongoose"

const schema = new mongoose.Schema({
  user: {type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true},
  classes: {type: mongoose.Schema.Types.ObjectId, ref: "Class"},
  students: [{type: mongoose.Schema.Types.ObjectId, ref: "Student"}],
  announcements: {type: mongoose.Schema.Types.ObjectId, ref: "Announcement"},
  assignments: {type: mongoose.Schema.Types.ObjectId, ref: "Assignment"},
  exams: {type: mongoose.Schema.Types.ObjectId, ref: "Exam"},
  event: {type: mongoose.Schema.Types.ObjectId, ref: "Event"},
identification: {
    front: {type: String, default: ""},
    back: {type: String, default: ""}
}
  
}, { timestamps: true })

export const Teacher = mongoose.model("Teacher", schema)
