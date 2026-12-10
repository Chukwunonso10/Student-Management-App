import bcrypt from "bcryptjs"
import { getPool, query } from "../config/db.js"
import { findEmailConflict } from "../helper.js"

async function hydrateGuardians(guardianRows) {
    if (guardianRows.length === 0) return []
    const ids = guardianRows.map((g) => g.id)
    const placeholders = ids.map(() => "?").join(",")

    const linkedWards = await query(
        `SELECT gs.guardianId, s.id AS studentId, u.firstName, u.lastName, u.email, c.className
         FROM guardian_students gs
         JOIN students s ON s.id = gs.studentId
         JOIN users u ON u.id = s.userId
         LEFT JOIN classes c ON c.id = s.classId
         WHERE gs.guardianId IN (${placeholders}) AND u.isDeleted = 0`,
        ids
    )

    const wardsByGuardian = new Map()
    for (const w of linkedWards) {
        const key = String(w.guardianId)
        if (!wardsByGuardian.has(key)) wardsByGuardian.set(key, [])
        wardsByGuardian.get(key).push({
            id: String(w.studentId),
            firstName: w.firstName,
            lastName: w.lastName,
            email: w.email,
            className: w.className || "",
        })
    }

    return guardianRows.map((g) => ({
        id: String(g.id),
        userId: String(g.userId),
        firstName: g.firstName || "",
        lastName: g.lastName || "",
        email: g.email || "",
        gender: g.gender || "Others",
        phoneNumber: g.phoneNumber || "",
        address: {
            street: g.street || "",
            city: g.city || "",
            state: g.state || "",
            country: g.country || "",
        },
        isActive: Boolean(g.isActive),
        idType: g.idType || "NIN",
        photo: g.photo || "",
        students: wardsByGuardian.get(String(g.id)) || [],
        createdAt: g.createdAt,
    }))
}

const GUARDIAN_SELECT = `
    SELECT g.id, g.userId, g.idType, g.photo, g.createdAt,
           u.firstName, u.lastName, u.email, u.gender, u.phoneNumber,
           u.street, u.city, u.state, u.country, u.isActive, u.isDeleted
    FROM guardians g
    JOIN users u ON u.id = g.userId
`

export const getGuardians = async (req, res, next) => {
    try {
        const { search = "" } = req.query
        const where = ["u.isDeleted = 0"]
        const params = []

        if (req.auth?.role === "Guardian") {
            if (!req.auth.profileId) {
                return res.status(200).json({ success: true, count: 0, guardians: [] })
            }
            where.push("g.id = ?")
            params.push(req.auth.profileId)
        }

        const rows = await query(
            `${GUARDIAN_SELECT} WHERE ${where.join(" AND ")} ORDER BY g.createdAt DESC`,
            params
        )
        const hydrated = await hydrateGuardians(rows)

        const searchTerm = String(search).trim().toLowerCase()
        const filtered = hydrated.filter((g) => {
            if (!searchTerm) return true
            const fullName = `${g.firstName} ${g.lastName}`.toLowerCase()
            const emailMatch = g.email.toLowerCase().includes(searchTerm)
            const idTypeMatch = g.idType.toLowerCase().includes(searchTerm)
            const wardMatch = g.students.some((s) =>
                `${s.firstName} ${s.lastName}`.toLowerCase().includes(searchTerm)
            )
            return fullName.includes(searchTerm) || emailMatch || idTypeMatch || wardMatch
        })

        return res.status(200).json({
            success: true,
            count: filtered.length,
            guardians: filtered,
        })
    } catch (error) {
        next(error)
    }
}

export const createGuardian = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const {
            firstName,
            lastName,
            email,
            password,
            gender = "Others",
            phoneNumber = "",
            idType = "NIN",
            studentIds = [],
            address,
        } = req.body || {}

        if (!firstName?.trim() || !lastName?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "firstName, lastName, email, and password are required",
            })
        }
        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "Password must be at least 8 characters long",
            })
        }

        const normalizedEmail = email.trim().toLowerCase()
        const conflictMessage = await findEmailConflict(normalizedEmail)
        if (conflictMessage) {
            return res.status(409).json({
                success: false,
                error: true,
                message: conflictMessage,
            })
        }

        const validStudentIds = Array.isArray(studentIds) ? [...new Set(studentIds.filter(Boolean))] : []
        const hashedPassword = await bcrypt.hash(password, 12)

        await conn.beginTransaction()
        const [userRes] = await conn.execute(
            `INSERT INTO users (firstName, lastName, email, password, role, gender, phoneNumber, street, city, state, country)
             VALUES (?, ?, ?, ?, 'Guardian', ?, ?, ?, ?, ?, ?)`,
            [
                firstName.trim(),
                lastName.trim(),
                normalizedEmail,
                hashedPassword,
                gender,
                String(phoneNumber).trim(),
                address?.street?.trim() || "",
                address?.city?.trim() || "",
                address?.state?.trim() || "",
                address?.country?.trim() || "",
            ]
        )

        const [guardRes] = await conn.execute(
            "INSERT INTO guardians (userId, idType) VALUES (?, ?)",
            [userRes.insertId, idType]
        )

        for (const studentId of validStudentIds) {
            await conn.execute(
                "INSERT IGNORE INTO guardian_students (guardianId, studentId) VALUES (?, ?)",
                [guardRes.insertId, studentId]
            )
            await conn.execute("UPDATE students SET guardianId = ? WHERE id = ?", [
                guardRes.insertId,
                studentId,
            ])
        }
        await conn.commit()

        const createdRows = await query(`${GUARDIAN_SELECT} WHERE g.id = ? LIMIT 1`, [guardRes.insertId])
        const [guardian] = await hydrateGuardians(createdRows)

        return res.status(201).json({
            success: true,
            message: "Guardian created successfully",
            guardian,
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}

export const linkGuardianStudents = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const { id } = req.params
        const { studentIds = [] } = req.body || {}

        const guardRows = await query("SELECT id FROM guardians WHERE id = ? LIMIT 1", [id])
        if (guardRows.length === 0) {
            return res.status(404).json({ success: false, error: true, message: "Guardian not found" })
        }

        const validIds = Array.isArray(studentIds) ? [...new Set(studentIds.filter(Boolean))] : []

        await conn.beginTransaction()
        await conn.execute("DELETE FROM guardian_students WHERE guardianId = ?", [id])
        await conn.execute("UPDATE students SET guardianId = NULL WHERE guardianId = ?", [id])

        for (const studentId of validIds) {
            await conn.execute(
                "INSERT IGNORE INTO guardian_students (guardianId, studentId) VALUES (?, ?)",
                [id, studentId]
            )
            await conn.execute("UPDATE students SET guardianId = ? WHERE id = ?", [id, studentId])
        }
        await conn.commit()

        const updatedRows = await query(`${GUARDIAN_SELECT} WHERE g.id = ? LIMIT 1`, [id])
        const [guardian] = await hydrateGuardians(updatedRows)

        return res.status(200).json({
            success: true,
            message: "Linked students updated successfully",
            guardian,
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}
