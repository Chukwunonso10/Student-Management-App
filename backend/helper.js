import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';


//1. make the connect to create your cloud storage
const connectCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
};

export { cloudinary, connectCloudinary };

//create your multer engine that will hold and validate the request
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

//handle errors in multer. 
//since upload.single() returns a middleware
//and attaches the image in req.file.buffer
export const handleAdminUploadPhoto = (req, res, next) => {
    multermiddleware(req, res, (error) => {
        if (error) {
            error.statusCode = 400
            return next(error)
        }
        next()
    })
}

//uploading to cloudinary
export const uploadToCloudinary = (fileBuffer, folder = "school_administration") => {
    const pipeline = new Promise((resolve, reject) => {
        // const stream = cloudinary.uploader.upload_stream(uploadoptions, callback)
        const stream = cloudinary.uploader.upload_stream({ folder, resource_type: "auto" }, (error, result) => {
            if (error) {
                return reject(error)
            }
            resolve({ url: result.secure_url, public_id: result.public_id })
        })

        stream.end(fileBuffer)
    })

    return pipeline;
}

export const deleteFromCloudinary = async (public_id) => {
    if (!public_id) return
    let response = await cloudinary.uploader.destroy(public_id)
    // Fallback for Cloudinary Dynamic Folder mode where public_id has no folder prefix
    if (response.result === 'not found' && public_id.includes('/')) {
        const idWithoutFolder = public_id.split('/').pop()
        response = await cloudinary.uploader.destroy(idWithoutFolder)
    }
    console.log('Destroy result for', public_id, '-->', response)
    return response
}