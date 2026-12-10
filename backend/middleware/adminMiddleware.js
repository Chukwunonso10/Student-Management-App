import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import { query } from "../config/db.js"

export const adminMiddleware = async (req, res, next) => {
    try {
        const auth = req.headers.authorization
        if (!auth || !auth.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Not authorized: token not found" })
        }

        const token = auth.split(" ")[1]
        if (!token) {
            return res.status(401).json({ message: "Token not Found" })
        }

        const decoded = jwt.verify(token, ENV.JWT_SECRETE)
        const rows = await query(
            "SELECT id, firstName, lastName, photo, email, isActive, createdAt, updatedAt FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1",
            [decoded.email]
        )
        if (rows.length === 0) {
            return res.status(404).json({ message: "Admin user Not Found" })
        }

        req.user = rows[0]
        next()
    } catch (error) {
        console.log("authentication error", error.message)
        res.status(401).json({ success: false, error: true, message: "unauthorized" })
    }
}
