import bcrypt from "bcryptjs"
import User from "../model/userModel.js"
import { Guardian } from "../model/guardianModel.js"
import { Student } from "../model/studentModel.js"

const serializeGuardian = (guardian) => ({
    id: guardian._id,
    userId: guardian.user?._id || null,
    firstName: guardian.user?.firstName || "",
    lastName: guardian.user?.lastName || "",
    email: guardian.user?.email || "",
    gender: guardian.user?.gender || "Others",
    phoneNumber: guardian.user?.contactInfo?.phoneNumber || "",
    address: guardian.user?.address || { street: "", city: "", state: "", country: "" },
    isActive: guardian.user?.isActive ?? true,
    idType: guardian.idType || "NIN",
    photo: guardian.photo || "",
    students: (guardian.students || []).map((s) => ({
        id: s._id,
        firstName: s.user?.firstName || "",
        lastName: s.user?.lastName || "",
        email: s.user?.email || "",
        className: s.class?.className || "",
    })),
    createdAt: guardian.createdAt,
})

/**
 * List guardians. Guardians only view their own profile; Admins and Teachers view all.
 */
export const getGuardians = async (req, res, next) => {
    try {
        const { search = "" } = req.query
        const filter = {}

        if (req.auth?.role === "Guardian") {
            filter._id = req.auth.profileId || null
        }

        const guardians = await Guardian.find(filter)
            .populate("user", "firstName lastName email gender contactInfo address isActive isDeleted")
            .populate({
                path: "students",
                populate: [
                    { path: "user", select: "firstName lastName email" },
                    { path: "class", select: "className classCode" },
                ],
            })
            .sort({ createdAt: -1 })

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = guardians.filter((g) => {
            if (!g.user || g.user.isDeleted) return false
            if (!searchTerm) return true

            const fullName = `${g.user.firstName} ${g.user.lastName}`.toLowerCase()
            const emailMatch = g.user.email.toLowerCase().includes(searchTerm)
            const idTypeMatch = (g.idType || "").toLowerCase().includes(searchTerm)
            const studentMatch = (g.students || []).some((s) =>
                `${s.user?.firstName || ""} ${s.user?.lastName || ""}`.toLowerCase().includes(searchTerm)
            )
            return fullName.includes(searchTerm) || emailMatch || idTypeMatch || studentMatch
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            guardians: filtered.map(serializeGuardian),
        })
    } catch (error) {
        next(error)
    }
}

/**
 * Create a new Guardian account + profile, optionally linked to existing students.
 */
export const createGuardian = async (req, res, next) => {
    try {
        const {
            firstName,
            lastName,
            email,
            password,
            gender,
            phoneNumber = "",
            idType = "NIN",
            studentIds = [],
            address,
        } = req.body || {}

        if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "firstName, lastName, email, and password are required",
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Password must be at least 8 characters long",
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const existing = await User.findOne({ email: normalizedEmail })
        if (existing) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A user with this email already exists",
            })
        }

        const validStudentIds = Array.isArray(studentIds) ? studentIds.filter(Boolean) : []
        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await User.create({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "Guardian",
            ...(gender && { gender }),
            contactInfo: {
                phoneNumber: String(phoneNumber).trim(),
                whatsappNumber: "",
            },
            ...(address && {
                address: {
                    street: address.street?.trim() || "",
                    city: address.city?.trim() || "",
                    state: address.state?.trim() || "",
                    country: address.country?.trim() || "",
                },
            }),
        })

        const guardian = await Guardian.create({
            user: user._id,
            idType,
            students: validStudentIds,
        })

        if (validStudentIds.length > 0) {
            await Student.updateMany({ _id: { $in: validStudentIds } }, { guardian: guardian._id })
        }

        const populated = await Guardian.findById(guardian._id)
            .populate("user", "firstName lastName email gender contactInfo address isActive")
            .populate({
                path: "students",
                populate: [
                    { path: "user", select: "firstName lastName email" },
                    { path: "class", select: "className classCode" },
                ],
            })

        return res.status(201).json({
            success: true,
            message: "Guardian created successfully",
            guardian: serializeGuardian(populated),
        })
    } catch (error) {
        next(error)
    }
}

/**
 * Link or update the list of students associated with a Guardian.
 */
export const linkGuardianStudents = async (req, res, next) => {
    try {
        const { id } = req.params
        const { studentIds = [] } = req.body || {}

        const guardian = await Guardian.findById(id)
        if (!guardian) {
            return res.status(404).json({ success: false, error: true, message: "Guardian not found" })
        }

        const validIds = Array.isArray(studentIds) ? studentIds.filter(Boolean) : []

        // Clear guardian reference from previously linked students no longer in the list
        await Student.updateMany(
            { guardian: guardian._id, _id: { $nin: validIds } },
            { $unset: { guardian: 1 } }
        )

        guardian.students = validIds
        await guardian.save()

        if (validIds.length > 0) {
            await Student.updateMany({ _id: { $in: validIds } }, { guardian: guardian._id })
        }

        const populated = await Guardian.findById(guardian._id)
            .populate("user", "firstName lastName email gender contactInfo address isActive")
            .populate({
                path: "students",
                populate: [
                    { path: "user", select: "firstName lastName email" },
                    { path: "class", select: "className classCode" },
                ],
            })

        return res.status(200).json({
            success: true,
            message: "Linked students updated successfully",
            guardian: serializeGuardian(populated),
        })
    } catch (error) {
        next(error)
    }
}
