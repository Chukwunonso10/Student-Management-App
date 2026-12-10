import { v2 as cloudinary } from "cloudinary"
import multer from "multer"
import { query } from "./config/db.js"

/**
 * Checks whether an email is already used by an Admin or User account (case-insensitive).
 */
export const findEmailConflict = async (normalizedEmail) => {
    const [existingAdmins, existingUsers] = await Promise.all([
        query("SELECT id FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1", [normalizedEmail]),
        query("SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1", [normalizedEmail]),
    ])
    if (existingAdmins.length > 0) {
        return "This email belongs to an administrator account and cannot be used"
    }
    if (existingUsers.length > 0) {
        return "A user with this email already exists"
    }
    return null
}

// 1. make the connect to create your cloud storage
const connectCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    })
}

export { cloudinary, connectCloudinary }

const storage = multer.memoryStorage()

const Allowed_Types = ["image/jpeg", "image/jpg", "image/webp", "image/png", "application/pdf"]

const fileFilter = (req, file, callback) => {
    if (Allowed_Types.includes(file.mimetype)) {
        callback(null, true)
    } else {
        callback(new Error("only JPG JPEG, PNG, PDF Files are allowed"))
    }
}

export const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
})

export const multermiddleware = upload.single("photo")

export const handleAdminUploadPhoto = (req, res, next) => {
    multermiddleware(req, res, (error) => {
        if (error) {
            error.statusCode = 400
            return next(error)
        }
        next()
    })
}

export const uploadToCloudinary = (fileBuffer, folder = "school_administration") => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "auto" }, (error, result) => {
            if (error) return reject(error)
            resolve({ url: result.secure_url, public_id: result.public_id })
        })
        stream.end(fileBuffer)
    })
}

export const deleteFromCloudinary = async (public_id) => {
    if (!public_id) return
    let response = await cloudinary.uploader.destroy(public_id)
    if (response.result === "not found" && public_id.includes("/")) {
        const idWithoutFolder = public_id.split("/").pop()
        response = await cloudinary.uploader.destroy(idWithoutFolder)
    }
    console.log("Destroy result for", public_id, "-->", response)
    return response
}
