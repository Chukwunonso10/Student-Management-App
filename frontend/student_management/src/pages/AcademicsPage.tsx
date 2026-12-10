import React, { useEffect, useState } from "react"
import { BookMarked, BookOpen, Layers, Plus, Users } from "lucide-react"
import {
  createClass,
  createCourse,
  createSubject,
  createTeacher,
  getClasses,
  getCourses,
  getSubjects,
  getTeachers,
  type AuthUser,
  type ClassItem,
  type CourseItem,
  type SubjectItem,
  type TeacherItem,
} from "../api/client"
import { Modal } from "../components/Modal"

type Tab = "classes" | "subjects" | "courses" | "teachers"

const emptyClassForm = { className: "", classCode: "", academicYear: "2026", grade: "", teacherId: "" }
const emptySubjectForm = { name: "", code: "", classId: "", teacherId: "" }
const emptyTeacherForm = { firstName: "", lastName: "", email: "", password: "" }
const emptyCourseForm = {
  courseName: "",
  courseCode: "",
  courseType: "Core",
  courseStatus: "Active",
  classIds: [] as string[],
  teacherIds: [] as string[],
}

export function AcademicsPage({ user }: { user: AuthUser }) {
  const [tab, setTab] = useState<Tab>("classes")
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [teachers, setTeachers] = useState<TeacherItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [classModal, setClassModal] = useState(false)
  const [subjectModal, setSubjectModal] = useState(false)
  const [courseModal, setCourseModal] = useState(false)
  const [teacherModal, setTeacherModal] = useState(false)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)

  const [classForm, setClassForm] = useState(emptyClassForm)
  const [subjectForm, setSubjectForm] = useState(emptySubjectForm)
  const [courseForm, setCourseForm] = useState(emptyCourseForm)
  const [teacherForm, setTeacherForm] = useState(emptyTeacherForm)

  useEffect(() => {
    async function loadAcademics() {
      try {
        const [classesRes, subjectsRes, coursesRes, teachersRes] = await Promise.all([
          getClasses(),
          getSubjects(),
          getCourses(),
          getTeachers(),
        ])
        setClasses(classesRes.classes)
        setSubjects(subjectsRes.subjects)
        setCourses(coursesRes.courses)
        setTeachers(teachersRes.teachers)
        setError("")
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load academic records"
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadAcademics()
  }, [refreshCount])

  function reloadData() {
    setRefreshCount((count) => count + 1)
  }

  async function handleCreateClass(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createClass(classForm)
      setClassModal(false)
      setClassForm(emptyClassForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create class")
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateSubject(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createSubject(subjectForm)
      setSubjectModal(false)
      setSubjectForm(emptySubjectForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create subject")
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateCourse(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createCourse(courseForm)
      setCourseModal(false)
      setCourseForm(emptyCourseForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create course")
    } finally {
      setSaving(false)
    }
  }

  async function handleCreateTeacher(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    if (teacherForm.email.trim().toLowerCase() === user.email.toLowerCase()) {
      setModalError("This email belongs to your administrator account and cannot be used.")
      return
    }
    try {
      setSaving(true)
      await createTeacher(teacherForm)
      setTeacherModal(false)
      setTeacherForm(emptyTeacherForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create teacher")
    } finally {
      setSaving(false)
    }
  }

  function toggleCourseClass(classId: string) {
    if (courseForm.classIds.includes(classId)) {
      setCourseForm({ ...courseForm, classIds: courseForm.classIds.filter((id) => id !== classId) })
    } else {
      setCourseForm({ ...courseForm, classIds: [...courseForm.classIds, classId] })
    }
  }

  const isAdmin = user.role === "Admin"
  const isStudent = user.role === "Student"

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>{isStudent ? "My Class & Subjects" : "Classes, Courses, Subjects & Teachers"}</h1>
          <p>
            {isStudent
              ? "View your assigned class, subjects, courses, and class teachers."
              : "Organize academic structure, course tracks, and teaching staff."}
          </p>
        </div>

        {isAdmin && (
          <div className="hero-actions">
            {tab === "classes" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setClassModal(true)
                }}
              >
                <Plus size={16} /> Add Class
              </button>
            )}
            {tab === "subjects" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setSubjectModal(true)
                }}
              >
                <Plus size={16} /> Add Subject
              </button>
            )}
            {tab === "courses" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setCourseModal(true)
                }}
              >
                <Plus size={16} /> Add Course
              </button>
            )}
            {tab === "teachers" && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setTeacherModal(true)
                }}
              >
                <Plus size={16} /> Add Teacher
              </button>
            )}
          </div>
        )}
      </div>

      <div className="chip-group">
        <button type="button" className={`chip ${tab === "classes" ? "active" : ""}`} onClick={() => setTab("classes")}>
          <Layers size={14} /> Classes ({classes.length})
        </button>
        <button type="button" className={`chip ${tab === "subjects" ? "active" : ""}`} onClick={() => setTab("subjects")}>
          <BookOpen size={14} /> Subjects ({subjects.length})
        </button>
        <button type="button" className={`chip ${tab === "courses" ? "active" : ""}`} onClick={() => setTab("courses")}>
          <BookMarked size={14} /> Courses ({courses.length})
        </button>
        <button type="button" className={`chip ${tab === "teachers" ? "active" : ""}`} onClick={() => setTab("teachers")}>
          <Users size={14} /> Teachers ({teachers.length})
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading && <div className="panel">Loading records...</div>}

      {!loading && tab === "classes" && (
        classes.length === 0 ? (
          <div className="panel empty-state">
            <Layers size={28} />
            <strong>{isStudent ? "Not assigned to a class yet" : "No classes created yet"}</strong>
            <span>
              {isStudent
                ? "Once an administrator assigns you to a class, it will appear here."
                : "Create a class first before adding subjects or enrolling students."}
            </span>
          </div>
        ) : (
          <div className="card-grid">
            {classes.map((c) => (
              <article key={c.id} className="record-card">
                <div className="record-card-top">
                  <div>
                    <span className="code-tag mono">{c.classCode}</span>
                    <h3>{c.className}</h3>
                  </div>
                  <span className="status-pill active">{c.academicYear}</span>
                </div>
                <div className="record-meta">
                  <div>
                    <span>Students</span>
                    <strong className="mono">{c.studentCount}</strong>
                  </div>
                  <div>
                    <span>Lead Teacher</span>
                    <strong>{c.teachers[0]?.name || "Unassigned"}</strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {!loading && tab === "subjects" && (
        subjects.length === 0 ? (
          <div className="panel empty-state">
            <BookOpen size={28} />
            <strong>No subjects created yet</strong>
            <span>Add subjects and link them to a class.</span>
          </div>
        ) : (
          <div className="panel table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject Name</th>
                  <th>Class</th>
                  <th>Teacher</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">{s.code}</td>
                    <td>{s.name}</td>
                    <td>{s.class ? `${s.class.className} (${s.class.classCode})` : "—"}</td>
                    <td>{s.teacher?.name || "Unassigned"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {!loading && tab === "courses" && (
        courses.length === 0 ? (
          <div className="panel empty-state">
            <BookMarked size={28} />
            <strong>No courses created yet</strong>
            <span>Add Core, Elective, or Optional curriculum courses.</span>
          </div>
        ) : (
          <div className="card-grid">
            {courses.map((course) => (
              <article key={course.id} className="record-card">
                <div className="record-card-top">
                  <div>
                    <span className="code-tag mono">{course.courseCode}</span>
                    <h3>{course.courseName}</h3>
                  </div>
                  <span className={`status-pill ${course.courseStatus === "Active" ? "active" : "inactive"}`}>
                    {course.courseStatus}
                  </span>
                </div>
                <div className="record-meta">
                  <div>
                    <span>Type</span>
                    <strong>{course.courseType}</strong>
                  </div>
                  <div>
                    <span>Classes</span>
                    <strong>
                      {course.classes.length > 0
                        ? course.classes.map((cl) => cl.classCode).join(", ")
                        : "General"}
                    </strong>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {!loading && tab === "teachers" && (
        teachers.length === 0 ? (
          <div className="panel empty-state">
            <Users size={28} />
            <strong>No teachers added yet</strong>
            <span>Create teacher accounts to assign them to classes and subjects.</span>
          </div>
        ) : (
          <div className="card-grid">
            {teachers.map((t) => {
              const initials = `${t.firstName[0] || ""}${t.lastName[0] || ""}`.toUpperCase()
              return (
                <article key={t.id} className="record-card">
                  <div className="record-card-top">
                    <div className="identity">
                      <div className="avatar-badge indigo">{initials}</div>
                      <div>
                        <h3>{t.firstName} {t.lastName}</h3>
                        <p>{t.email}</p>
                      </div>
                    </div>
                    <span className={`status-pill ${t.isActive ? "active" : "inactive"}`}>
                      {t.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="record-meta">
                    <div>
                      <span>Assigned Class</span>
                      <strong>{t.class ? `${t.class.className} (${t.class.classCode})` : "Unassigned"}</strong>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )
      )}

      <Modal open={classModal} title="Create Class" onClose={() => setClassModal(false)}>
        <form onSubmit={handleCreateClass} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <label className="field">
            <span>Class Name *</span>
            <input
              type="text"
              required
              placeholder="e.g., Grade 10 Science"
              value={classForm.className}
              onChange={(e) => setClassForm({ ...classForm, className: e.target.value })}
            />
          </label>
          <div className="two-col">
            <label className="field">
              <span>Class Code *</span>
              <input
                type="text"
                required
                placeholder="e.g., G10-SCI"
                value={classForm.classCode}
                onChange={(e) => setClassForm({ ...classForm, classCode: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Academic Year *</span>
              <input
                type="text"
                required
                value={classForm.academicYear}
                onChange={(e) => setClassForm({ ...classForm, academicYear: e.target.value })}
              />
            </label>
          </div>
          <label className="field">
            <span>Assign Teacher (optional)</span>
            <select
              value={classForm.teacherId}
              onChange={(e) => setClassForm({ ...classForm, teacherId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setClassModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Create Class"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={subjectModal} title="Create Subject" onClose={() => setSubjectModal(false)}>
        <form onSubmit={handleCreateSubject} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <div className="two-col">
            <label className="field">
              <span>Subject Name *</span>
              <input
                type="text"
                required
                placeholder="e.g., Mathematics"
                value={subjectForm.name}
                onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Subject Code *</span>
              <input
                type="text"
                required
                placeholder="e.g., MATH101"
                value={subjectForm.code}
                onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
              />
            </label>
          </div>
          <label className="field">
            <span>Class *</span>
            <select
              required
              value={subjectForm.classId}
              onChange={(e) => setSubjectForm({ ...subjectForm, classId: e.target.value })}
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} ({c.classCode})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Teacher (optional)</span>
            <select
              value={subjectForm.teacherId}
              onChange={(e) => setSubjectForm({ ...subjectForm, teacherId: e.target.value })}
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setSubjectModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Create Subject"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={courseModal} title="Create Course" onClose={() => setCourseModal(false)}>
        <form onSubmit={handleCreateCourse} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <div className="two-col">
            <label className="field">
              <span>Course Name *</span>
              <input
                type="text"
                required
                maxLength={50}
                placeholder="e.g., Computer Science Track"
                value={courseForm.courseName}
                onChange={(e) => setCourseForm({ ...courseForm, courseName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Course Code (max 10) *</span>
              <input
                type="text"
                required
                maxLength={10}
                placeholder="e.g., CSC-101"
                value={courseForm.courseCode}
                onChange={(e) => setCourseForm({ ...courseForm, courseCode: e.target.value })}
              />
            </label>
          </div>
          <div className="two-col">
            <label className="field">
              <span>Course Type</span>
              <select
                value={courseForm.courseType}
                onChange={(e) => setCourseForm({ ...courseForm, courseType: e.target.value })}
              >
                <option value="Core">Core</option>
                <option value="Elective">Elective</option>
                <option value="Optional">Optional</option>
              </select>
            </label>
            <label className="field">
              <span>Status</span>
              <select
                value={courseForm.courseStatus}
                onChange={(e) => setCourseForm({ ...courseForm, courseStatus: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </label>
          </div>
          {classes.length > 0 && (
            <div className="field">
              <span>Applicable Classes (optional)</span>
              <div className="checkbox-list">
                {classes.map((c) => (
                  <label key={c.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={courseForm.classIds.includes(c.id)}
                      onChange={() => toggleCourseClass(c.id)}
                    />
                    <span>{c.className} ({c.classCode})</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setCourseModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Create Course"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={teacherModal} title="Add Teacher" onClose={() => setTeacherModal(false)}>
        <form onSubmit={handleCreateTeacher} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <div className="two-col">
            <label className="field">
              <span>First Name *</span>
              <input
                type="text"
                required
                maxLength={20}
                value={teacherForm.firstName}
                onChange={(e) => setTeacherForm({ ...teacherForm, firstName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Last Name *</span>
              <input
                type="text"
                required
                maxLength={20}
                value={teacherForm.lastName}
                onChange={(e) => setTeacherForm({ ...teacherForm, lastName: e.target.value })}
              />
            </label>
          </div>
          <label className="field">
            <span>Email *</span>
            <input
              type="email"
              required
              value={teacherForm.email}
              onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Password (min 8 chars) *</span>
            <input
              type="password"
              required
              minLength={8}
              value={teacherForm.password}
              onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setTeacherModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Create Teacher"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
