export const notFound = (req, res, next) => {
    const error = new Error(`Not Found: ${req.originalUrl}`)
    res.status(404)
    next(error)
}

export const errorHandler = (error, req, res, next) => {
    let statusCode = error.statusCode || (res.statusCode === 200 ? 500 : res.statusCode)
    let message = error.message

    if (error.name === "ValidationError") {
        statusCode = 400
        message = Object.values(error.errors)
            .map((e) => e.message)
            .join(", ")
    } else if (error.name === "CastError") {
        statusCode = 400
        message = "Invalid record identifier"
    } else if (error.code === 11000) {
        statusCode = 409
        const duplicateField = Object.keys(error.keyPattern || {})[0] || "record"
        message = `A record with this ${duplicateField} already exists`
    }

    res.status(statusCode).json({
        success: false,
        error: true,
        message,
        ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
    })
}
