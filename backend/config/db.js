import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import mysql from "mysql2/promise"
import { ENV } from "./env.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let pool = null
let initialized = false

function getPoolConfig() {
    if (ENV.MYSQL_URL) {
        const parsed = new URL(ENV.MYSQL_URL)
        const sslMode = parsed.searchParams.get("ssl-mode") || parsed.searchParams.get("ssl")
        return {
            host: parsed.hostname,
            port: Number(parsed.port || 3306),
            user: decodeURIComponent(parsed.username),
            password: decodeURIComponent(parsed.password),
            database: parsed.pathname.replace(/^\//, ""),
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            multipleStatements: true,
            ...(sslMode && sslMode !== "DISABLED" && { ssl: { rejectUnauthorized: false } }),
        }
    }

    return {
        host: ENV.DB_HOST,
        port: ENV.DB_PORT,
        user: ENV.DB_USER,
        password: ENV.DB_PASSWORD,
        database: ENV.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        multipleStatements: true,
    }
}

export function getPool() {
    if (!pool) {
        pool = mysql.createPool(getPoolConfig())
    }
    return pool
}

export async function query(sql, params = []) {
    const [rows] = await getPool().execute(sql, params)
    return rows
}

export const ConnectDB = async () => {
    try {
        if (initialized && pool) {
            return pool
        }

        // Create database automatically if connecting with host/user/password
        if (!ENV.MYSQL_URL) {
            const adminConn = await mysql.createConnection({
                host: ENV.DB_HOST,
                port: ENV.DB_PORT,
                user: ENV.DB_USER,
                password: ENV.DB_PASSWORD,
            })
            await adminConn.query(
                `CREATE DATABASE IF NOT EXISTS \`${ENV.DB_NAME.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
            )
            await adminConn.end()
        }

        const activePool = getPool()
        await activePool.query("SELECT 1")

        // Ensure all relational tables exist
        const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8")
        await activePool.query(schemaSql)

        initialized = true
        console.log("MySQL Connected & Schema Verified")
        return activePool
    } catch (error) {
        console.log(`MySQL Connection failed: ${error.message}`)
        throw error
    }
}
