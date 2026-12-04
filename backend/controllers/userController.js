import bcrypt from "bcryptjs"
import User from "../model/userModel.js"

const serializeUser = (user) => ({
    id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
})

export const createUser = async (req, res, next) => {
    try {
        const { firstName, lastName, email, password, role } = req.body || {}
        if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "firstName, lastName, email, and password are required!"
            })
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "password must be at least 8 characters long"
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const isExists = await User.findOne({ email: normalizedEmail })
        if (isExists) {
            return res.status(409).json({ success: false, error: true, message: "This user already exists" })
        }

        const hashedPassword = await bcrypt.hash(password, 12)
        const newUser = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            ...(role && { role })
        })

        return res.status(201).json({
            success: true,
            error: false,
            message: "account created successfully",
            user: serializeUser(newUser)
        })
    } catch (error) {
        next(error)
    }
}

export const getUsers = async (req, res, next) => {
    try {
        const users = await User.find({ isDeleted: false }).sort({ createdAt: -1 })
        return res.status(200).json({
            success: true,
            error: false,
            count: users.length,
            users: users.map(serializeUser)
        })
    } catch (error) {
        next(error)
    }
}