import mongoose from "mongoose"

const Role = ["Student", "Teacher", "Guardian"]
const userModel = new mongoose.Schema({
    firstName: {type: String, required: true, maxlength: [20, "first name must not exceed 20 characters"]},
    lastName: {type: String, required: true, maxlength: [20, "last name must not exceed 20 characters"]},
    email: {type: String, required: true, trim: true, unique: true,lowercase:true },
    password: {type: String, required: true, select:false, minlength: [8, "password must be atleast 8 characters long"]},
    gender: {type:String, enum: ["Male", "Female", "Others"], default: "Others"},
    age: {type: Number, default: null},
    contactInfo: {
        phoneNumber: {type: String, trim:true, default: ""},
        whatsappNumber: {type: String, trim:true, default: ""},
    },
    role: {type: String, enum: Role, default: "Student"},
    dateOfBirth: {type:Date},
    address: {
        street: {type: String, trim: true, default: ""},
        city: {type: String, trim: true, default: ""},
        state: {type: String, trim: true, default: ""},
        country: {type: String, trim:true, default: ""}
    },
    socialMedia: {
        facebook: {type: String, trim: true, default: ""},
        instagram: {type: String, trim: true, default: ""},
        linkedln: {type: String, trim: true, default: ""},
        twitter: {type: String, trim: true, default: ""},
        youtube: {type: String, trim: true, default: ""},
        website: {type: String, trim: true, default: ""}
    },
    isActive: {type: Boolean, default: true},
    isDeleted: {type: Boolean, default: false}
}, {timestamps: true})

const User = mongoose.model("User", userModel)
export default User;