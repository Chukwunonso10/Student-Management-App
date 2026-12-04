import mongoose from "mongoose"

const schema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    idType: { type: String, enum: ["NIN", "Driver's License", "Passport", "others"], default: "NIN" },
    photo: { type: String, default: "" },
    emergencyContacts: { type: String, trim: true, maxlength: [50, "emergency contacts must be less than 5o characters"] },
    identification: {
        front: { type: String, default: "" },
        back: { type: String, default: "" }
    },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class" },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course" },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
    exam: { type: mongoose.Schema.Types.ObjectId, ref: "Exam" },
    guardian: { type: mongoose.Schema.Types.ObjectId, ref: "Guardian" },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment" },
    attendance: { type: mongoose.Schema.Types.ObjectId, ref: "Attendance"} 
}, { timestamps: true })

export const Student = mongoose.model("Student", schema)
