import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { ENV } from "../config/env.js"
import { query } from "../config/db.js"
import { deleteFromCloudinary, uploadToCloudinary } from "../helper.js"

const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" })

const serializer = (admin) => ({
    id: String(admin.id),
    firstName: admin.firstName,
    lastName: admin.lastName,
    photo: admin.photo || "",
    email: admin.email,
    isActive: Boolean(admin.isActive),
    createdAt: admin.createdAt ? formatter.format(new Date(admin.createdAt)) : null,
    updatedAt: admin.updatedAt ? formatter.format(new Date(admin.updatedAt)) : null,
})

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {}
        if (!email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Bad request: email and password are required",
            })
        }

        const rows = await query(
            "SELECT id, firstName, lastName, photo, email, password, isActive, createdAt, updatedAt FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1",
            [email.trim().toLowerCase()]
        )
        if (rows.length === 0) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }


        const admin = rows[0]
        const isPassword = await bcrypt.compare(password, admin.password)
        if (!isPassword) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

        const token = jwt.sign({ email: admin.email, firstName: admin.firstName }, ENV.JWT_SECRETE, { expiresIn: "1d" })
        res.status(200).json({
            success: true,
            error: false,
            message: "Successfully logged in",
            token,
            admin: serializer(admin),
        })
    } catch (error) {
        next(error)
    }
}

export const getMe = async (req, res, next) => {
    try {
        return res.status(200).json({
            success: true,
            error: false,
            admin: serializer(req.user),
        })
    } catch (error) {
        next(error)
    }
}

export const getAdmin = async (req, res, next) => {
    try {
        const admins = await query(
            "SELECT id, firstName, lastName, photo, email, isActive, createdAt, updatedAt FROM admins"
        )
        if (admins.length === 0) return res.status(404).json({ message: "no Admin record found" })
        res.status(200).json({
            success: true,
            error: false,
            message: "successfully fetched all admins",
            admin: admins.map((item) => serializer(item)),
        })
    } catch (error) {
        next(error)
    }
}

export const updateAdminProfile = async (req, res, next) => {
    try {
        const { currentPassword, newPassword, confirmPassword, firstName, lastName } = req.body || {}

        const fields = []
        const values = []

        if (firstName && firstName.trim() !== "") {
            fields.push("firstName = ?")
            values.push(firstName.trim())
        }
        if (lastName && lastName.trim() !== "") {
            fields.push("lastName = ?")
            values.push(lastName.trim())
        }

        if (currentPassword && currentPassword !== "") {
            if (!newPassword?.trim() || !confirmPassword?.trim()) {
                return res.status(400).json({ message: "new password and confirm password are required" })
            }
            if (newPassword.length < 8) {
                return res.status(400).json({ message: "password should be at least 8 characters long" })
            }
            if (newPassword !== confirmPassword) {
                return res.status(400).json({ message: "new password and confirm password do not match" })
            }
            if (currentPassword === newPassword) {
                return res.status(400).json({ message: "current password cannot be the same as new password" })
            }

            const currentRows = await query("SELECT password FROM admins WHERE id = ? LIMIT 1", [req.user.id])
            const isMatch = await bcrypt.compare(currentPassword, currentRows[0].password)
            if (!isMatch) return res.status(401).json({ message: "current password is incorrect" })

            const hashedPassword = await bcrypt.hash(newPassword, 12)
            fields.push("password = ?")
            values.push(hashedPassword)
        }

        if (fields.length === 0 && !req.file) {
            return res.status(400).json({ message: "Enter valid fields to update" })
        }

        if (req.file) {
            const uploadedPhoto = await uploadToCloudinary(req.file.buffer, "admins")
            fields.push("photo = ?")
            values.push(uploadedPhoto.url)

            if (req.user?.photo && req.user.photo.includes("https://res.cloudinary.com")) {
                const oldPublicId = req.user.photo.split("/").slice(-2).join("/").split(".")[0]
                await deleteFromCloudinary(oldPublicId)
            }
        }

        values.push(req.user.id)
        await query(`UPDATE admins SET ${fields.join(", ")} WHERE id = ?`, values)

        const updatedRows = await query(
            "SELECT id, firstName, lastName, photo, email, isActive, createdAt, updatedAt FROM admins WHERE id = ? LIMIT 1",
            [req.user.id]
        )
        if (updatedRows.length === 0) return res.status(404).json({ message: "update failed" })

        res.status(200).json({
            success: true,
            error: false,
            message: "successfully updated admin",
            admin: serializer(updatedRows[0]),
        })
    } catch (error) {
        next(error)
    }
}
