import mongoose from "mongoose"

const schema = new mongoose.Schema({
    street: { type: String, trim: true, required: true },
    location: { type: String, trim: true, required: true },
    isActive: { type: Boolean, default: true }
}, { timestamps: true })

export const Address = mongoose.model("Address", schema)
