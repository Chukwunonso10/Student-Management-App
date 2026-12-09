import mongoose from "mongoose";
import { ENV } from "./env.js"


export const ConnectDB = async ()=>{
    try {
        if (mongoose.connection.readyState === 1) {
            return
        }
        await mongoose.connect(ENV.MONGO_URI)
        if (mongoose.connection.readyState === 1) {
            console.log("MONGODB Connected successfully")
        } else if (mongoose.connection.readyState === 0) {
            console.log("MONGODB DISCONNECTED")
        }
    } catch (error) {
        console.log(`MONGODB Connection failed: ${error.message}`)
        process.exit(1)
    }
}