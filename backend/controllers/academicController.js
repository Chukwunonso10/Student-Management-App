import { getPool, query } from "../config/db.js"

function computeGrade(score, totalMarks) {
    const pct = (score / totalMarks) * 100
    if (pct >= 80) return "A"
    if (pct >= 70) return "B"
    if (pct >= 60) return "C"
    if (pct >= 50) return "D"
    return "F"
}

export const getClasses = async (req, res, next) => {
    try {
        const where = ["c.isActive = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, classes: [] })
            }
            where.push("c.id = ?")
            params.push(req.auth.classId)
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, classes: [] })
            }
            const placeholders = wardClassIds.map(() => "?").join(",")
            where.push(`c.id IN (${placeholders})`)
            params.push(...wardClassIds)
        }

        const classes = await query(
            `SELECT c.id, c.className, c.classCode, c.academicYear, c.grade, c.createdAt,
                    (SELECT COUNT(*) FROM students s WHERE s.classId = c.id) AS studentCount
             FROM classes c
             WHERE ${where.join(" AND ")}
             ORDER BY c.createdAt DESC`,
            params
        )

        const classIds = classes.map((c) => c.id)
        const teachersByClass = new Map()
        if (classIds.length > 0) {
            const placeholders = classIds.map(() => "?").join(",")
            const teacherRows = await query(
                `SELECT ct.classId, t.id AS teacherId, u.firstName, u.lastName
                 FROM class_teachers ct
                 JOIN teachers t ON t.id = ct.teacherId
                 JOIN users u ON u.id = t.userId
                 WHERE ct.classId IN (${placeholders}) AND u.isDeleted = 0`,
                classIds
            )
            for (const row of teacherRows) {
                const key = String(row.classId)
                if (!teachersByClass.has(key)) teachersByClass.set(key, [])
                teachersByClass.get(key).push({
                    id: String(row.teacherId),
                    name: `${row.firstName} ${row.lastName}`,
                })
            }
        }

        const data = classes.map((c) => ({
            id: String(c.id),
            className: c.className,
            classCode: c.classCode,
            academicYear: c.academicYear,
            grade: c.grade,
            studentCount: Number(c.studentCount || 0),
            teachers: teachersByClass.get(String(c.id)) || [],
            createdAt: c.createdAt,
        }))

        return res.status(200).json({ success: true, count: data.length, classes: data })
    } catch (error) {
        next(error)
    }
}

export const createClass = async (req, res, next) => {
    const conn = await getPool().getConnection()
    try {
        const { className, classCode, academicYear, grade, teacherId } = req.body || {}
        if (!className?.trim() || !classCode?.trim() || !academicYear?.trim()) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "className, classCode, and academicYear are required",
            })
        }

        const normalizedCode = classCode.trim().toUpperCase()
        const existing = await query("SELECT id FROM classes WHERE classCode = ? LIMIT 1", [normalizedCode])
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A class with this code already exists",
            })
        }

        await conn.beginTransaction()
        const [result] = await conn.execute(
            "INSERT INTO classes (className, classCode, academicYear, grade) VALUES (?, ?, ?, ?)",
            [
                className.trim(),
                normalizedCode,
                academicYear.trim(),
                grade !== undefined && grade !== "" ? Number(grade) : null,
            ]
        )

        if (teacherId) {
            await conn.execute("INSERT IGNORE INTO class_teachers (classId, teacherId) VALUES (?, ?)", [
                result.insertId,
                teacherId,
            ])
            await conn.execute("UPDATE teachers SET classId = ? WHERE id = ?", [result.insertId, teacherId])
        }
        await conn.commit()

        const createdRows = await query(
            "SELECT id, className, classCode, academicYear, grade FROM classes WHERE id = ? LIMIT 1",
            [result.insertId]
        )
        const c = createdRows[0]

        return res.status(201).json({
            success: true,
            message: "Class created successfully",
            classItem: {
                id: String(c.id),
                className: c.className,
                classCode: c.classCode,
                academicYear: c.academicYear,
                grade: c.grade,
                studentCount: 0,
                teachers: [],
            },
        })
    } catch (error) {
        await conn.rollback().catch(() => {})
        next(error)
    } finally {
        conn.release()
    }
}

export const getSubjects = async (req, res, next) => {
    try {
        const { classId = "" } = req.query
        const where = ["sub.isActive = 1"]
        const params = []

        if (req.auth?.role === "Student") {
            if (!req.auth.classId) {
                return res.status(200).json({ success: true, count: 0, subjects: [] })
            }
            where.push("sub.classId = ?")
            params.push(req.auth.classId)
        } else if (req.auth?.role === "Guardian") {
            const wardClassIds = req.auth.wardClassIds || []
            if (wardClassIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, subjects: [] })
            }
            const placeholders = wardClassIds.map(() => "?").join(",")
            where.push(`sub.classId IN (${placeholders})`)
            params.push(...wardClassIds)
        } else if (classId && classId !== "all") {
            where.push("sub.classId = ?")
            params.push(classId)
        }

        const subjects = await query(
            `SELECT sub.id, sub.name, sub.code, sub.classId, sub.teacherId,
                    c.className, c.classCode,
                    u.firstName AS teacherFirstName, u.lastName AS teacherLastName
             FROM subjects sub
             LEFT JOIN classes c ON c.id = sub.classId
             LEFT JOIN teachers t ON t.id = sub.teacherId
             LEFT JOIN users u ON u.id = t.userId
             WHERE ${where.join(" AND ")}
             ORDER BY sub.createdAt DESC`,
            params
        )

        const data = subjects.map((s) => ({
            id: String(s.id),
            name: s.name,
            code: s.code,
            class: s.classId ? { id: String(s.classId), className: s.className, classCode: s.classCode } : null,
            teacher:
                s.teacherId && s.teacherFirstName
                    ? { id: String(s.teacherId), name: `${s.teacherFirstName} ${s.teacherLastName}` }
                    : null,
        }))

        return res.status(200).json({ success: true, count: data.length, subjects: data })
    } catch (error) {
        next(error)
    }
}

export const createSubject = async (req, res, next) => {
    try {
        const { name, code, classId, teacherId } = req.body || {}
        if (!name?.trim() || !code?.trim() || !classId) {
            return res.status(400).json({
                success: false,
                error: true,
                message: "name, code, and classId are required",
            })
        }

        const normalizedCode = code.trim().toUpperCase()
        const existing = await query("SELECT id FROM subjects WHERE code = ? LIMIT 1", [normalizedCode])
        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                error: true,
                message: "A subject with this code already exists",
            })
        }

        const result = await query(
            "INSERT INTO subjects (name, code, classId, teacherId) VALUES (?, ?, ?, ?)",
            [name.trim(), normalizedCode, classId, teacherId || null]
        )

        const rows = await query(
            `SELECT sub.id, sub.name, sub.code, sub.classId, sub.teacherId,
                    c.className, c.classCode,
                    u.firstName AS teacherFirstName, u.lastName AS teacherLastName
             FROM subjects sub
             LEFT JOIN classes c ON c.id = sub.classId
             LEFT JOIN teachers t ON t.id = sub.teacherId
             LEFT JOIN users u ON u.id = t.userId
             WHERE sub.id = ? LIMIT 1`,
            [result.insertId]
        )
        const s = rows[0]

        return res.status(201).json({
            success: true,
            message: "Subject created successfully",
            subject: {
                id: String(s.id),
                name: s.name,
                code: s.code,
                class: s.classId ? { id: String(s.classId), className: s.className, classCode: s.classCode } : null,
                teacher:
                    s.teacherId && s.teacherFirstName
                        ? { id: String(s.teacherId), name: `${s.teacherFirstName} ${s.teacherLastName}` }
                        : null,
            },
        })
    } catch (error) {
        next(error)
    }
}

const RESULT_SELECT = `
    SELECT r.id, r.examTitle, r.term, r.score, r.totalMarks, r.grade, r.remarks, r.createdAt,
           r.studentId, r.classId, r.subjectId,
           u.firstName AS studentFirstName, u.lastName AS studentLastName, u.email AS studentEmail,
           c.className, c.classCode,
           sub.name AS subjectName, sub.code AS subjectCode
    FROM results r
    LEFT JOIN students s ON s.id = r.studentId
    LEFT JOIN users u ON u.id = s.userId
    LEFT JOIN classes c ON c.id = r.classId
    LEFT JOIN subjects sub ON sub.id = r.subjectId
`

export const getResults = async (req, res, next) => {
    try {
        const { classId = "", subjectId = "", search = "" } = req.query
        const where = ["1 = 1"]
        const params = []

        if (req.auth.role === "Student") {
            if (!req.auth.profileId) {
                return res.status(200).json({ success: true, count: 0, results: [] })
            }
            where.push("r.studentId = ?")
            params.push(req.auth.profileId)
        } else if (req.auth.role === "Guardian") {
            const linkedIds = req.auth.linkedStudentIds || []
            if (linkedIds.length === 0) {
                return res.status(200).json({ success: true, count: 0, results: [] })
            }
            const placeholders = linkedIds.map(() => "?").join(",")
            where.push(`r.studentId IN (${placeholders})`)
            params.push(...linkedIds)
        }

        if (classId && classId !== "all") {
            where.push("r.classId = ?")
            params.push(classId)
        }
        if (subjectId && subjectId !== "all") {
            where.push("r.subjectId = ?")
            params.push(subjectId)
        }

        const searchTerm = String(search).trim()
        if (searchTerm) {
            const like = `%${searchTerm}%`
            where.push(
                "(CONCAT(COALESCE(u.firstName, ''), ' ', COALESCE(u.lastName, '')) LIKE ? OR r.examTitle LIKE ? OR COALESCE(sub.name, '') LIKE ?)"
            )
            params.push(like, like, like)
        }

        const rows = await query(
            `${RESULT_SELECT} WHERE ${where.join(" AND ")} ORDER BY r.createdAt DESC`,
            params
        )

        const mapped = rows.map((r) => ({
            id: String(r.id),
            examTitle: r.examTitle,
            term: r.term,
            score: Number(r.score),
            totalMarks: Number(r.totalMarks),
            grade: r.grade,
            remarks: r.remarks || "",
            student: r.studentId
                ? {
                      id: String(r.studentId),
                      name: r.studentFirstName ? `${r.studentFirstName} ${r.studentLastName}` : "Student",
                      email: r.studentEmail || "",
                  }
                : null,
            class: r.classId ? { id: String(r.classId), className: r.className, classCode: r.classCode } : null,
            subject: r.subjectId ? { id: String(r.subjectId), name: r.subjectName, code: r.subjectCode } : null,
            createdAt: r.createdAt,
        }))

        return res.status(200).json({ success: true, count: mapped.length, results: mapped })
    } catch (error) {
        next(error)
    }
}

export const createResult = async (req, res, next) => {
    try {
        const { studentId, classId, subjectId, examTitle, term, score, totalMarks = 100, remarks = "" } = req.body || {}
        if (!studentId || !classId || !subjectId || !examTitle?.trim() || score === undefined || score === "") {
            return res.status(400).json({
                success: false,
                error: true,
                message: "studentId, classId, subjectId, examTitle, and score are required",
            })
        }

        const numericScore = Number(score)
        const numericTotal = Number(totalMarks) || 100
        if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > numericTotal) {
            return res.status(400).json({
                success: false,
                error: true,
                message: `Score must be between 0 and ${numericTotal}`,
            })
        }

        const grade = computeGrade(numericScore, numericTotal)

        const insertRes = await query(
            `INSERT INTO results (studentId, classId, subjectId, examTitle, term, score, totalMarks, grade, remarks, recordedBy)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                studentId,
                classId,
                subjectId,
                examTitle.trim(),
                term?.trim() || "Term 1",
                numericScore,
                numericTotal,
                grade,
                remarks.trim(),
                req.auth.id,
            ]
        )

        const rows = await query(`${RESULT_SELECT} WHERE r.id = ? LIMIT 1`, [insertRes.insertId])
        const r = rows[0]

        return res.status(201).json({
            success: true,
            message: "Result recorded successfully",
            result: {
                id: String(r.id),
                examTitle: r.examTitle,
                term: r.term,
                score: Number(r.score),
                totalMarks: Number(r.totalMarks),
                grade: r.grade,
                remarks: r.remarks || "",
                student: r.studentId
                    ? {
                          id: String(r.studentId),
                          name: r.studentFirstName ? `${r.studentFirstName} ${r.studentLastName}` : "Student",
                          email: r.studentEmail || "",
                      }
                    : null,
                class: r.classId ? { id: String(r.classId), className: r.className, classCode: r.classCode } : null,
                subject: r.subjectId ? { id: String(r.subjectId), name: r.subjectName, code: r.subjectCode } : null,
                createdAt: r.createdAt,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getDashboardOverview = async (req, res, next) => {
    try {
        const isStudent = req.auth.role === "Student"
        const isGuardian = req.auth.role === "Guardian"

        let resultWhere = "1 = 1"
        let resultParams = []
        let classWhere = "isActive = 1"
        let classParams = []
        let subjectWhere = "isActive = 1"
        let subjectParams = []
        let courseCountQuery = ["SELECT COUNT(*) AS total FROM courses WHERE courseStatus = 'Active'", []]
        let examWhere = "isActive = 1"
        let examParams = []
        let assignmentWhere = "isActive = 1"
        let assignmentParams = []

        if (isStudent) {
            resultWhere = req.auth.profileId ? "r.studentId = ?" : "1 = 0"
            resultParams = req.auth.profileId ? [req.auth.profileId] : []

            if (req.auth.classId) {
                classWhere = "isActive = 1 AND id = ?"
                classParams = [req.auth.classId]
                subjectWhere = "isActive = 1 AND classId = ?"
                subjectParams = [req.auth.classId]
                courseCountQuery = [
                    "SELECT COUNT(DISTINCT c.id) AS total FROM courses c JOIN course_classes cc ON cc.courseId = c.id WHERE c.courseStatus = 'Active' AND cc.classId = ?",
                    [req.auth.classId],
                ]
                examWhere = "isActive = 1 AND classId = ?"
                examParams = [req.auth.classId]
                assignmentWhere = "isActive = 1 AND classId = ?"
                assignmentParams = [req.auth.classId]
            } else {
                classWhere = "1 = 0"
                subjectWhere = "1 = 0"
                courseCountQuery = ["SELECT 0 AS total", []]
                examWhere = "1 = 0"
                assignmentWhere = "1 = 0"
            }
        } else if (isGuardian) {
            const linkedIds = req.auth.linkedStudentIds || []
            const wardClassIds = req.auth.wardClassIds || []

            if (linkedIds.length > 0) {
                resultWhere = `r.studentId IN (${linkedIds.map(() => "?").join(",")})`
                resultParams = [...linkedIds]
            } else {
                resultWhere = "1 = 0"
            }

            if (wardClassIds.length > 0) {
                const ph = wardClassIds.map(() => "?").join(",")
                classWhere = `isActive = 1 AND id IN (${ph})`
                classParams = [...wardClassIds]
                subjectWhere = `isActive = 1 AND classId IN (${ph})`
                subjectParams = [...wardClassIds]
                courseCountQuery = [
                    `SELECT COUNT(DISTINCT c.id) AS total FROM courses c JOIN course_classes cc ON cc.courseId = c.id WHERE c.courseStatus = 'Active' AND cc.classId IN (${ph})`,
                    [...wardClassIds],
                ]
                examWhere = `isActive = 1 AND classId IN (${ph})`
                examParams = [...wardClassIds]
                assignmentWhere = `isActive = 1 AND classId IN (${ph})`
                assignmentParams = [...wardClassIds]
            } else {
                classWhere = "1 = 0"
                subjectWhere = "1 = 0"
                courseCountQuery = ["SELECT 0 AS total", []]
                examWhere = "1 = 0"
                assignmentWhere = "1 = 0"
            }
        }

        const [
            stuCountRows,
            teaCountRows,
            guardCountRows,
            clsCountRows,
            subCountRows,
            crsCountRows,
            exCountRows,
            assCountRows,
            annCountRows,
            evCountRows,
            recentRows,
            aggRows,
        ] = await Promise.all([
            isStudent
                ? Promise.resolve([{ total: 1 }])
                : isGuardian
                  ? Promise.resolve([{ total: (req.auth.linkedStudentIds || []).length }])
                  : query("SELECT COUNT(*) AS total FROM students"),
            query("SELECT COUNT(*) AS total FROM teachers"),
            query("SELECT COUNT(*) AS total FROM guardians"),
            query(`SELECT COUNT(*) AS total FROM classes WHERE ${classWhere}`, classParams),
            query(`SELECT COUNT(*) AS total FROM subjects WHERE ${subjectWhere}`, subjectParams),
            query(courseCountQuery[0], courseCountQuery[1]),
            query(`SELECT COUNT(*) AS total FROM exams WHERE ${examWhere}`, examParams),
            query(`SELECT COUNT(*) AS total FROM assignments WHERE ${assignmentWhere}`, assignmentParams),
            query("SELECT COUNT(*) AS total FROM announcements"),
            query("SELECT COUNT(*) AS total FROM events"),
            query(`${RESULT_SELECT} WHERE ${resultWhere} ORDER BY r.createdAt DESC LIMIT 5`, resultParams),
            query(
                `SELECT r.score, r.totalMarks, r.grade FROM results r WHERE ${resultWhere}`,
                resultParams
            ),
        ])

        const passCount = aggRows.filter((r) => r.grade !== "F").length
        const avgPct =
            aggRows.length > 0
                ? Math.round(
                      aggRows.reduce((acc, r) => acc + (Number(r.score) / Number(r.totalMarks)) * 100, 0) /
                          aggRows.length
                  )
                : 0
        const passRate = aggRows.length > 0 ? Math.round((passCount / aggRows.length) * 100) : 0

        return res.status(200).json({
            success: true,
            role: req.auth.role,
            stats: {
                studentCount: Number(stuCountRows[0]?.total || 0),
                teacherCount: Number(teaCountRows[0]?.total || 0),
                guardianCount: Number(guardCountRows[0]?.total || 0),
                classCount: Number(clsCountRows[0]?.total || 0),
                subjectCount: Number(subCountRows[0]?.total || 0),
                courseCount: Number(crsCountRows[0]?.total || 0),
                examCount: Number(exCountRows[0]?.total || 0),
                assignmentCount: Number(assCountRows[0]?.total || 0),
                announcementCount: Number(annCountRows[0]?.total || 0),
                eventCount: Number(evCountRows[0]?.total || 0),
                resultCount: aggRows.length,
                avgPercentage: avgPct,
                passRate,
            },
            recentResults: recentRows.map((r) => ({
                id: String(r.id),
                examTitle: r.examTitle,
                score: Number(r.score),
                totalMarks: Number(r.totalMarks),
                grade: r.grade,
                studentName: r.studentFirstName ? `${r.studentFirstName} ${r.studentLastName}` : "Student",
                subjectName: r.subjectName || "Subject",
                className: r.className || "Class",
            })),
        })
    } catch (error) {
        next(error)
    }
}
