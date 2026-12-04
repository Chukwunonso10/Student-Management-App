import mongoose from "mongoose"

const schema = new mongoose.Schema({
    firstName: {type: String, trim:true,  required: true, maxlength: [20, "First name must be less than 20 characters"]},
    lastName: {type: String, trim:true,  required: true, maxlength: [20, "last name must be less than 20 characters"]},
    photo: {type: String, trim:true},
    email: {type: String, trim: true, required:true, unique:true, maxlength: [50, "emails must be less than 50 characters"], match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "please provide a valid email address"] },
    password: {type: String,required: true, minlength: [8, "password must be atleast 8 characters long"], select:false},
    isActive: {type: Boolean, default: true}
    
}, { timestamps: true })

const Admin = mongoose.model("Admin", schema)
export default Admin;
