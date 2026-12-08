import express from "express"

import { ENV } from "./config/env.js"
import { ConnectDB } from "./config/db.js"
import cors from "cors"
import { errorHandler, notFound } from "./middleware/errorMiddleware.js"
import { seed } from "./utils.js"
import adminRoute from "./routes/adminRoute.js"
import userRoutes from "./routes/userRoutes.js"
import authRoutes from "./routes/authRoutes.js"
import studentRoutes from "./routes/studentRoutes.js"
import teacherRoutes from "./routes/teacherRoutes.js"
import academicRoutes from "./routes/academicRoutes.js"
import { connectCloudinary } from "./helper.js"

const PORT = ENV.PORT
await ConnectDB()
connectCloudinary()

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

const allowedOrigins = [
    ENV.FRONTEND_URL?.replace(/\/+$/, ""),
    "http://localhost:5173"
].filter(Boolean)

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}))

app.use("/api/auth", authRoutes)
app.use("/api/admin", adminRoute)
app.use("/api/users", userRoutes)
app.use("/api/students", studentRoutes)
app.use("/api/teachers", teacherRoutes)
app.use("/api", academicRoutes)

app.get("/", (req, res) => {
    res.status(200).json({ message: "Student Management API is live" })
})


app.get("/api/health", (req, res) => {
    res.status(200).json({
        message: "app is healthy and running",
        version: "v 1.0.0 ",
        timestamps: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        status: `OK`
    })
})

await seed()
app.use(notFound)
app.use(errorHandler)

if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log(`app is listening on port ${PORT}`)
    })
}

export default app