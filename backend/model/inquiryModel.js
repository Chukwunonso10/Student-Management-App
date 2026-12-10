import mongoose from "mongoose"

const schema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: [80, "Name must be less than 80 characters"] },
        email: { type: String, required: true, trim: true, lowercase: true },
        subject: { type: String, trim: true, default: "Admissions Inquiry" },
        message: { type: String, required: true, trim: true, maxlength: [1000, "Message must be less than 1000 characters"] },
        status: { type: String, enum: ["New", "Reviewed"], default: "New" },
    },
    { timestamps: true }
)

export const Inquiry = mongoose.model("Inquiry", schema)
