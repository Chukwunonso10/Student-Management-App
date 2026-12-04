import React, { useEffect, useState } from "react"
import { BookOpen, Layers, Plus, Users } from "lucide-react"
import {
  createClass,
  createSubject,
  createTeacher,
  getClasses,
  getSubjects,
  getTeachers,
  type AuthUser,
  type ClassItem,
  type SubjectItem,
  type TeacherItem,
} from "../api/client"
import { Modal } from "../components/Modal"

type Tab = "classes" | "subjects" | "teachers"

const emptyClassForm = { className: "", classCode: "", academicYear: "2026", grade: "", teacherId: "" }
const emptySubjectForm = { name: "", code: "", classId: "", teacherId: "" }
const emptyTeacherForm = { firstName: "", lastName: "", email: "", password: "" }

export function AcademicsPage({ user }: { user: AuthUser }) {
  const [tab, setTab] = useState<Tab>("classes")
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [teachers, setTeachers] = useState<TeacherItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [classModal, setClassModal] = useState(false)
  const [subjectModal, setSubjectModal] = useState(false)
  const [teacherModal, setTeacherModal] = useState(false)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)

  const [classForm, setClassForm] = useState(emptyClassForm)
  const [subjectForm, setSubjectForm] = useState(emptySubjectForm)
  const [teacherForm, setTeacherForm] = useState(emptyTeacherForm)

  useEffect(() => {
    async function loadAcademics() {
      try {
        const [classesRes, subjectsRes, teachersRes] = await Promise.all([
          getClasses(),
          getSubjects(),
          getTeachers(),
        ])
        setClasses(classesRes.classes)
        setSubjects(subjectsRes.subjects)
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

  async function handleCreateTeacher(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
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

  const isAdmin = user.role === "Admin"

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>Classes, Subjects &amp; Teachers</h1>
          <p>Organize academic structure and assign teaching responsibilities.</p>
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
            <strong>No classes created yet</strong>
            <span>Create a class first before adding subjects or enrolling students.</span>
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

      <Modal open={teacherModal} title="Add Teacher" onClose={() => setTeacherModal(false)}>
        <form onSubmit={handleCreateTeacher} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <div className="two-col">
            <label className="field">
              <span>First Name *</span>
              <input
                type="text"
                required
                value={teacherForm.firstName}
                onChange={(e) => setTeacherForm({ ...teacherForm, firstName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Last Name *</span>
              <input
                type="text"
                required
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
