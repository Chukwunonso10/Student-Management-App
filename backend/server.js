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
import guardianRoutes from "./routes/guardianRoutes.js"
import courseRoutes from "./routes/courseRoutes.js"
import examRoutes from "./routes/examRoutes.js"
import assignmentRoutes from "./routes/assignmentRoutes.js"
import attendanceRoutes from "./routes/attendanceRoutes.js"
import campusRoutes from "./routes/campusRoutes.js"
import { connectCloudinary } from "./helper.js"

const PORT = ENV.PORT
await ConnectDB()
connectCloudinary()

const app = express()

app.use(express.json())
app.use(express.urlencoded({ extended: true }))



app.use(cors({
    origin: "https://student-management-app-five-tau.vercel.app",
    credentials: true
}))
   

app.use("/api/auth", authRoutes)
app.use("/api/admin", adminRoute)
app.use("/api/users", userRoutes)
app.use("/api/students", studentRoutes)
app.use("/api/teachers", teacherRoutes)
app.use("/api/guardians", guardianRoutes)
app.use("/api/courses", courseRoutes)
app.use("/api/exams", examRoutes)
app.use("/api/assignments", assignmentRoutes)
app.use("/api/attendance", attendanceRoutes)
app.use("/api", academicRoutes)
app.use("/api", campusRoutes)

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