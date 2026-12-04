
export const notFound = (req, res, next)=> {
    const error = new Error(`Not Found: ${req.originalUrl}`)
    res.status(404)
    next(error)
}


export const errorHandler = (error, req, res, next) => {
    const statusCode = error.statusCode || (res.statusCode === 200 ? 500 : res.statusCode)
    res.status(statusCode).json({
        success: false,
        error: true,
        message: error.message,
        ...(process.env.NODE_ENV !== "production" && { stack: error.stack })
    })
}