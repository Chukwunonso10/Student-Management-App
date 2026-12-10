export const notFound = (req, res, next) => {
    const error = new Error(`Not Found: ${req.originalUrl}`)
    res.status(404)
    next(error)
}

export const errorHandler = (error, req, res, next) => {
    let statusCode = error.statusCode || (res.statusCode === 200 ? 500 : res.statusCode)
    let message = error.message

    if (error.code === "ER_DUP_ENTRY") {
        statusCode = 409
        message = "A record with that unique value already exists"
    } else if (
        error.code === "ER_NO_REFERENCED_ROW_2" ||
        error.code === "ER_BAD_NULL_ERROR" ||
        error.code === "ER_DATA_TOO_LONG" ||
        error.code === "ER_TRUNCATED_WRONG_VALUE" ||
        error.code === "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD"
    ) {
        statusCode = 400
    }

    res.status(statusCode).json({
        success: false,
        error: true,
        message,
        ...(process.env.NODE_ENV !== "production" && { stack: error.stack }),
    })
}
