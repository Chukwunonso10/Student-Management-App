import Admin from "./model/AdminModel.js"
import bcrypt from "bcryptjs"

const adminUser = {
    firstName: "General",
    lastName: "user",
    email: "kuzuechinonsojude@gmail.com",
    photo: "",
    password: "generals",
}

 export const seed = async (req, res)=>{
    const existingAdmin = await Admin.findOne({email: adminUser.email})
    if(existingAdmin){
        // console.log("Admin user already exists")
        return existingAdmin
    }

    const hashedPassword = await bcrypt.hash(adminUser.password, 12)

    const Admins = await Admin.create({
        ...adminUser, password: hashedPassword
    })
 }