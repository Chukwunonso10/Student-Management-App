import Admin from "../model/AdminModel.js"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import crypto from "crypto"
import { ENV } from "../config/env.js"
import { deleteFromCloudinary, uploadToCloudinary } from "../helper.js"


const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium" })

const serializer = (admin) => ({
    id: admin._id,
    firstName: admin.firstName,
    lastName: admin.lastName,
    photo: admin.photo || "",
    email: admin.email,
    isActive: admin.isActive,
    createdAt: admin.createdAt ? formatter.format(new Date(admin.createdAt)) : null,
    updatedAt: admin.updatedAt ? formatter.format(new Date(admin.updatedAt)) : null,
})


export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {}
        if (!email?.trim() || !password) {
            return res.status(400).json({ success: false, error: true, message: "Bad request: email and password are required" })
        }

        const admin = await Admin.findOne({ email: email.trim().toLowerCase() }).select("+password")
        if (!admin) {
            return res.status(401).json({ success: false, error: true, message: "Invalid email or password" })
        }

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
            admin: serializer(admin)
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
            admin: serializer(req.user)
        })
    } catch (error) {
        next(error)
    }
}


export const getAdmin = async (req, res, next) => {
    try {
        const admin = await Admin.find()
        if (admin.length === 0) return res.status(404).json({ message: "no Admin record found" })
        res.status(200).json({
            success: true,
            error: false,
            message: "successfully fetched all admins",
            admin: admin.map(item => serializer(item)),

        })
    } catch (error) {
        next(error)
    }
}

export const updateAdminProfile = async (req, res, next) => {
    try {
        const { currentPassword, newPassword, confirmPassword, firstName, lastName } = req.body || {}

        let updateObject = {}
        if (firstName && firstName.trim() !== "") {
            updateObject.firstName = firstName.trim()
        }
        if (lastName && lastName.trim() !== "") {
            updateObject.lastName = lastName.trim()
        }
        if (currentPassword && currentPassword !== "") {
            if (!newPassword?.trim() || !confirmPassword?.trim()) return res.status(400).json({ message: "new password and confirm password are required" })

            else if (newPassword.length < 8) return res.status(400).json({ message: "password should be at least 8 characters long" })
            else if (newPassword !== confirmPassword) return res.status(400).json({ message: "new password and confirm password do not match" })

            else if (currentPassword === newPassword) return res.status(400).json({ message: "current password cannot be the same as new password" })

            const currentUser = await Admin.findOne({ email: req.user.email }).select("+password")
            const isMatch = await bcrypt.compare(currentPassword, currentUser.password)
            if (!isMatch) return res.status(401).json({ message: "current password is incorrect" })

            const hashedPassword = await bcrypt.hash(newPassword, 12)

            updateObject.password = hashedPassword
        }
        if (Object.keys(updateObject).length === 0 && !req.file) {
            return res.status(400).json({ message: "Enter valid fields to update" })
        }
        if (req.file) {
            const admin = await Admin.findOne({ email: req.user.email }).lean()
            const uploadedPhoto = await uploadToCloudinary(req.file.buffer, "admins")
            updateObject.photo = uploadedPhoto.url

            if (admin?.photo && admin.photo.includes('https://res.cloudinary.com')) {
                const oldPublicId = admin.photo.split('/').slice(-2).join('/').split('.')[0];

                await deleteFromCloudinary(oldPublicId);
            }
        }

        const updatedAdmin = await Admin.findOneAndUpdate({ email: req.user.email }, { $set: updateObject }, { new: true, runValidators: true })
        if (!updatedAdmin) return res.status(404).json({ message: "update failed" })

        res.status(200).json({
            success: true,
            error: false,
            message: "successfully updated admin",
            admin: serializer(updatedAdmin)
        })

    } catch (error) {
        next(error)
    }
}