import { getPool, query } from "../config/db.js"

async function hydrateCourses(courseRows) {
    if (courseRows.length === 0) return []
    const ids = courseRows.map((c) => c.id)
    const placeholders = ids.map(() => "?").join(",")

    const [classRows, subjectRows, teacherRows] = await Promise.all([
        query(
            `SELECT cc.courseId, cl.id AS classId, cl.className, cl.classCode
             FROM course_classes cc
             JOIN classes cl ON cl.id = cc.classId
             WHERE cc.courseId IN (${placeholders})`,
            ids
        ),
        query(
            `SELECT cs.courseId, sub.id AS subjectId, sub.name, sub.code
             FROM course_subjects cs
             JOIN subjects sub ON sub.id = cs.subjectId
             WHERE cs.courseId IN (${placeholders})`,
            ids
        ),
        query(
            `SELECT ct.courseId, t.id AS teacherId, u.firstName, u.lastName
             FROM course_teachers ct
             JOIN teachers t ON t.id = ct.teacherId
             JOIN users u ON u.id = t.userId
             WHERE ct.courseId IN (${placeholders}) AND u.isDeleted = 0`,
            ids
        ),
    ])

    const mapGroup = (rows, mapper) => {
        const map = new Map()
        for (const r of rows) {
            const key = String(r.courseId)
            if (!map.has(key)) map.set(key, [])
            map.get(key).push(mapper(r))
        }
        return map
    }

    const classMap = mapGroup(classRows, (r) => ({
        id: String(r.classId),
        className: r.className,
        classCode: r.classCode,
    }))
    const subjectMap = mapGroup(subjectRows, (r) => ({
        id: String(r.subjectId),
        name: r.name,
        code: r.code,
    }))
    const teacherMap = mapGroup(teacherRows, (r) => ({
        id: String(r.teacherId),
        name: `${r.firstName} ${r.lastName}`,
    }))

    return courseRows.map((c) => ({
        id: String(c.id),
        courseName: c.courseName || "",
        courseCode: c.courseCode,
        courseType: c.courseType || "Core",
        courseStatus: c.courseStatus || "Active",
        classes: classMap.get(String(c.id)) || [],
        subjects: subjectMap.get(String(c.id)) || [],
        teachers: teacherMap.get(String(c.id)) || [],
        studentCount: 0,
        createdAt: c.createdAt,
    }))
}

export const getCourses = async (req, res, next) => {
    try {
        const { status = "", type = "", search = "" } = req.query
        const where = ["1 = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, courses: [] })
            }
            where.push("c.id IN (SELECT courseId FROM course_classes WHERE classId = ?)")
            params.push(req.auth.classId)
        }

        if (status && status !== "all") {
            where.push("c.courseStatus = ?")
            params.push(status)
        }
        if (type && type !== "all") {
            where.push("c.courseType = ?")
            params.push(type)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push("(c.courseName LIKE ? OR c.courseCode LIKE ?)")
            params.push(like, like)
        }

        const rows = await query(
            `SELECT id, courseName, courseCode, courseType, courseStatus, createdAt
             FROM courses c
             WHERE ${where.join(" AND ")}
             ORDER BY c.createdAt DESC`,
            params
        )

        const hydrated = await hydrateCourses(rows)
        return res.status(200).json({ success: true, count: hydrated.length, courses: hydrated })
    } catch (error) {
        next(error)
    }
}

export const createCourse = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const {
            courseName,
            courseCode,
            courseType = "Core",
            courseStatus = "Active",
            classIds = [],
            subjectIds = [],
            teacherIds = [],
        } = req.body || {}

        if (!courseName?.trim() || !courseCode?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "courseName and courseCode are required",
            })
        }

        const normalizedCode = courseCode.trim().toUpperCase()
        const existing = await query("SELECT id FROM courses WHERE courseCode = ? LIMIT 1", [normalizedCode])
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A course with this code already exists",
            })
        }

        await conn.beginTransaction()
        const [courseRes] = await conn.execute(
            "INSERT INTO courses (courseName, courseCode, courseType, courseStatus) VALUES (?, ?, ?, ?)",
            [courseName.trim(), normalizedCode, courseType, courseStatus]
        )

        for (const classId of Array.isArray(classIds) ? classIds.filter(Boolean) : []) {
            await conn.execute("INSERT IGNORE INTO course_classes (courseId, classId) VALUES (?, ?)", [
                courseRes.insertId,
                classId,
            ])
        }
        for (const subjectId of Array.isArray(subjectIds) ? subjectIds.filter(Boolean) : []) {
            await conn.execute("INSERT IGNORE INTO course_subjects (courseId, subjectId) VALUES (?, ?)", [
                courseRes.insertId,
                subjectId,
            ])
        }
        for (const teacherId of Array.isArray(teacherIds) ? teacherIds.filter(Boolean) : []) {
            await conn.execute("INSERT IGNORE INTO course_teachers (courseId, teacherId) VALUES (?, ?)", [
                courseRes.insertId,
                teacherId,
            ])
        }
        await conn.commit()

        const createdRows = await query(
            "SELECT id, courseName, courseCode, courseType, courseStatus, createdAt FROM courses WHERE id = ? LIMIT 1",
            [courseRes.insertId]
        )
        const [course] = await hydrateCourses(createdRows)

        return res.status(201).json({
            success: true,
            message: "Course created successfully",
            course,
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}
