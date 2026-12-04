import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import Admin from "../model/AdminModel.js"


export const adminMiddleware = async (req, res, next) => {
    try {
        const auth = req.headers.authorization
        if (!auth || !auth.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Not authorized: token not found" })
        }

        console.log(auth)
        const token = auth.split(" ")[1]
        if (!token) {
            return res.status(401).json({ message: "Token not Found" })
        }

        const decoded = jwt.verify(token, ENV.JWT_SECRETE)
        console.log("the token is ", token)
        const adminUser = await Admin.findOne({ email: decoded.email })
        if (!adminUser) {
            return res.status(404).json({ message: "Admin user Not Found" })
        }


        req.user = adminUser
        next()
    } catch (error) {
        console.log("authentication error", error.message)
        res.status(401).json({ success: false, error: true, message: "unauthorized" })
    }
}