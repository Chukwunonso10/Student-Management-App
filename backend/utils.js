import bcrypt from "bcryptjs"
import { query } from "./config/db.js"

const adminUser = {
    firstName: "General",
    lastName: "user",
    email: "kuzuechinonsojude@gmail.com",
    photo: "",
    password: "generals",
}

export const seed = async () => {
    const existing = await query("SELECT id, email FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1", [
        adminUser.email,
    ])
    if (existing.length > 0) {
        return existing[0]
    }

    const hashedPassword = await bcrypt.hash(adminUser.password, 12)
    await query(
        "INSERT INTO admins (firstName, lastName, email, photo, password) VALUES (?, ?, ?, ?, ?)",
        [adminUser.firstName, adminUser.lastName, adminUser.email, adminUser.photo, hashedPassword]
    )
}
