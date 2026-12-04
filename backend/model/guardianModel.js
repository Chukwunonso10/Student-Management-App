import mongoose from "mongoose"

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: "Student" }],
  idType: { type: String, enum: ["NIN", "Drivers License", "PassPort", "Others"], default: "NIN" },
  photo: { type: String, default: "", trim: true },
  identification: {
    front: { type: String, default: "" },
    back: { type: String, default: "" }
  }
}, { timestamps: true })

export const Guardian = mongoose.model("Guardian", schema)
