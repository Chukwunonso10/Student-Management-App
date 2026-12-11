import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import mysql from "mysql2/promise"
import { ENV } from "./env.js"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let pool = null
let initialized = false

function isRemoteHost(host) {
    return Boolean(host && host !== "127.0.0.1" && host !== "localhost")
}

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
            maxIdle: 5,
            idleTimeout: 30000,
            queueLimit: 0,
            multipleStatements: true,
            enableKeepAlive: true,
            keepAliveInitialDelay: 10000,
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
        maxIdle: 5,
        idleTimeout: 30000,
        queueLimit: 0,
        multipleStatements: true,
        enableKeepAlive: true,
        keepAliveInitialDelay: 10000,
        ...(isRemoteHost(ENV.DB_HOST) && { ssl: { rejectUnauthorized: false } }),
    }
}

export function getPool() {
    if (!pool) {
        pool = mysql.createPool(getPoolConfig())
    }
    return pool
}

export async function query(sql, params = []) {
    try {
        const [rows] = await getPool().execute(sql, params)
        return rows
    } catch (error) {
        if (error.code === "ECONNRESET" || error.code === "PROTOCOL_CONNECTION_LOST" || error.code === "EPIPE") {
            const [rows] = await getPool().execute(sql, params)
            return rows
        }
        throw error
    }
}

export const ConnectDB = async () => {
    try {
        if (initialized && pool) {
            return pool
        }

        // Create database automatically if allowed
        if (!ENV.MYSQL_URL) {
            try {
                const adminConn = await mysql.createConnection({
                    host: ENV.DB_HOST,
                    port: ENV.DB_PORT,
                    user: ENV.DB_USER,
                    password: ENV.DB_PASSWORD,
                    ...(isRemoteHost(ENV.DB_HOST) && { ssl: { rejectUnauthorized: false } }),
                })
                await adminConn.query(
                    `CREATE DATABASE IF NOT EXISTS \`${ENV.DB_NAME.replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
                )
                await adminConn.end()
            } catch {
                // Hosted providers may restrict CREATE DATABASE if the database already exists
            }
        }

        const activePool = getPool()
        await activePool.query("SELECT 1")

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
