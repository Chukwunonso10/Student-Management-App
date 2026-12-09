import mongoose from "mongoose"

const schema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: [50, "Event can not be more than 50 characters"] },
    description: { type: String, trim: true, default: "", maxlength: [200, "description can not be more than 50 characters"] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    location: {type: String, default: "", trim:true},
    attendees: [{type: mongoose.Schema.Types.ObjectId, ref: "Student"}],
    organizers: [{type: mongoose.Schema.Types.ObjectId, ref: "Teacher"}],
    classes: [{type: mongoose.Schema.Types.ObjectId, ref: "Class"}]

}, { timestamps: true })

export const Event = mongoose.model("Event", schema)
