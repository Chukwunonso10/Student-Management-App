import React, { useEffect, useState } from "react"
import { LayoutGrid, List, Plus, Search, UserPlus } from "lucide-react"
import {
  assignStudentClass,
  createStudent,
  getClasses,
  getStudents,
  type AuthUser,
  type ClassItem,
  type StudentItem,
} from "../api/client"
import { Modal } from "../components/Modal"

const emptyStudentForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  gender: "Others",
  emergencyContacts: "",
  classId: "",
}

function getStepClass(currentStep: number, stepNumber: number) {
  if (currentStep === stepNumber) return "current"
  if (currentStep > stepNumber) return "done"
  return ""
}

export function StudentsPage({ user }: { user: AuthUser }) {
  const [students, setStudents] = useState<StudentItem[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Filters & view mode
  const [search, setSearch] = useState("")
  const [classFilter, setClassFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid")

  // Enroll student modal (3 steps)
  const [addOpen, setAddOpen] = useState(false)
  const [enrollStep, setEnrollStep] = useState<1 | 2 | 3>(1)
  const [form, setForm] = useState(emptyStudentForm)
  const [formError, setFormError] = useState("")
  const [saving, setSaving] = useState(false)

  // Assign class modal
  const [assignTarget, setAssignTarget] = useState<StudentItem | null>(null)
  const [assignClassId, setAssignClassId] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  useEffect(() => {
    async function loadStudentsAndClasses() {
      try {
        const [studentsRes, classesRes] = await Promise.all([
          getStudents({
            search: search.trim(),
            classId: classFilter,
            status: statusFilter === "all" ? "" : statusFilter,
          }),
          getClasses(),
        ])
        setStudents(studentsRes.students)
        setClasses(classesRes.classes)
        setError("")
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load students"
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadStudentsAndClasses()
  }, [search, classFilter, statusFilter, refreshCount])

  function reloadData() {
    setRefreshCount((count) => count + 1)
  }

  function openAddModal() {
    setFormError("")
    setEnrollStep(1)
    setAddOpen(true)
  }

  function openAssignModal(student: StudentItem) {
    setAssignTarget(student)
    setAssignClassId(student.class?.id || "")
  }

  function handleNextStep() {
    setFormError("")
    if (enrollStep === 1) {
      if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
        setFormError("Please enter first name, last name, and email.")
        return
      }
      if (form.email.trim().toLowerCase() === user.email.toLowerCase()) {
        setFormError("This email belongs to your administrator account and cannot be used.")
        return
      }
      if (form.password.length < 8) {
        setFormError("Password must be at least 8 characters.")
        return
      }
      setEnrollStep(2)
    } else if (enrollStep === 2) {
      setEnrollStep(3)
    }
  }

  function handlePreviousStep() {
    if (enrollStep === 3) setEnrollStep(2)
    else setEnrollStep(1)
  }

  async function handleCreateStudent(event: React.FormEvent) {
    event.preventDefault()
    setFormError("")
    try {
      setSaving(true)
      await createStudent(form)
      setAddOpen(false)
      setEnrollStep(1)
      setForm(emptyStudentForm)
      reloadData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create student"
      setFormError(message)
    } finally {
      setSaving(false)
    }
  }

  async function handleAssignClass(event: React.FormEvent) {
    event.preventDefault()
    if (!assignTarget || !assignClassId) return
    try {
      setSaving(true)
      await assignStudentClass(assignTarget.id, assignClassId)
      setAssignTarget(null)
      setAssignClassId("")
      reloadData()
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not assign class"
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  const selectedClassName =
    classes.find((c) => c.id === form.classId)?.className || "Unassigned"

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>{user.role === "Guardian" ? "My Wards" : "Student Directory"}</h1>
          <p>
            {user.role === "Guardian"
              ? "View enrollment details and assigned classes for your linked wards."
              : "Search records, filter by class or status, and assign students to classes."}
          </p>
        </div>
        {user.role === "Admin" && (
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} /> Enroll Student
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, email, or class..."
          />
        </div>

        <select
          className="filter-select"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          aria-label="Filter by class"
        >
          <option value="all">All Classes</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.className} ({c.classCode})
            </option>
          ))}
        </select>

        <div className="chip-group">
          {["all", "active", "inactive"].map((status) => (
            <button
              key={status}
              type="button"
              className={`chip ${statusFilter === status ? "active" : ""}`}
              onClick={() => setStatusFilter(status)}
            >
              {status[0].toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        <div className="view-toggle">
          <button
            type="button"
            className={viewMode === "grid" ? "active" : ""}
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
          <button
            type="button"
            className={viewMode === "table" ? "active" : ""}
            onClick={() => setViewMode("table")}
            aria-label="Table view"
          >
            <List size={16} />
          </button>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="records-count">
        Showing <strong>{students.length}</strong> {students.length === 1 ? "student" : "students"}
      </div>

      {loading ? (
        <div className="panel">Loading students...</div>
      ) : students.length === 0 ? (
        <div className="panel empty-state">
          <UserPlus size={28} />
          <strong>No student records match your filters</strong>
          <span>Try clearing your search or add your first student.</span>
        </div>
      ) : viewMode === "grid" ? (
        <div className="card-grid">
          {students.map((student) => {
            const initials = `${student.firstName[0] || ""}${student.lastName[0] || ""}`.toUpperCase()
            const classLabel = student.class
              ? `${student.class.className} (${student.class.classCode})`
              : "Unassigned"

            return (
              <article key={student.id} className="record-card">
                <div className="record-card-top">
                  <div className="identity">
                    <div className="avatar-badge">{initials}</div>
                    <div>
                      <h3>{student.firstName} {student.lastName}</h3>
                      <p>{student.email}</p>
                    </div>
                  </div>
                  <span className={`status-pill ${student.isActive ? "active" : "inactive"}`}>
                    {student.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="record-meta">
                  <div>
                    <span>Class</span>
                    <strong>{classLabel}</strong>
                  </div>
                  <div>
                    <span>Gender</span>
                    <strong>{student.gender}</strong>
                  </div>
                </div>

                {user.role !== "Guardian" && (
                  <div className="record-actions">
                    <button
                      type="button"
                      className="btn btn-secondary sm"
                      onClick={() => openAssignModal(student)}
                    >
                      Assign Class
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Email</th>
                <th>Class</th>
                <th>Status</th>
                {user.role !== "Guardian" && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.firstName} {student.lastName}</td>
                  <td>{student.email}</td>
                  <td>
                    {student.class
                      ? `${student.class.className} (${student.class.classCode})`
                      : "Unassigned"}
                  </td>
                  <td>
                    <span className={`status-pill ${student.isActive ? "active" : "inactive"}`}>
                      {student.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  {user.role !== "Guardian" && (
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary sm"
                        onClick={() => openAssignModal(student)}
                      >
                        Assign Class
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={addOpen}
        title="Enroll Student"
        subtitle="A guided enrollment flow for a polished new student record."
        onClose={() => setAddOpen(false)}
      >
        <div className="stepper">
          {[
            { num: 1, label: "Identity" },
            { num: 2, label: "Class & Contact" },
            { num: 3, label: "Confirm" },
          ].map((step) => (
            <div key={step.num} className={`step-item ${getStepClass(enrollStep, step.num)}`}>
              <span className="step-dot mono">{step.num}</span>
              <span className="step-label">{step.label}</span>
            </div>
          ))}
        </div>

        <form onSubmit={handleCreateStudent} className="modal-form">
          {formError && <div className="alert error">{formError}</div>}

          {enrollStep === 1 && (
            <>
              <div className="two-col">
                <label className="field">
                  <span>First Name *</span>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={form.firstName}
                    onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  />
                </label>
                <label className="field">
                  <span>Last Name *</span>
                  <input
                    type="text"
                    required
                    maxLength={20}
                    value={form.lastName}
                    onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                <span>Email *</span>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Temporary Password (min 8 chars) *</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </label>
            </>
          )}

          {enrollStep === 2 && (
            <>
              <div className="two-col">
                <label className="field">
                  <span>Gender</span>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Others">Others</option>
                  </select>
                </label>
                <label className="field">
                  <span>Emergency Contact</span>
                  <input
                    type="text"
                    placeholder="e.g., +233 55 123 4567"
                    value={form.emergencyContacts}
                    onChange={(e) => setForm({ ...form, emergencyContacts: e.target.value })}
                  />
                </label>
              </div>
              <label className="field">
                <span>Assign to Class (optional)</span>
                <select
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                >
                  <option value="">Unassigned</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.className} ({c.classCode})
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {enrollStep === 3 && (
            <div className="review-box">
              <div><span>Student Name</span><strong>{form.firstName} {form.lastName}</strong></div>
              <div><span>Email</span><strong>{form.email}</strong></div>
              <div><span>Gender</span><strong>{form.gender}</strong></div>
              <div><span>Assigned Class</span><strong>{selectedClassName}</strong></div>
              <div><span>Emergency Contact</span><strong>{form.emergencyContacts || "—"}</strong></div>
            </div>
          )}

          <div className="modal-actions">
            {enrollStep > 1 ? (
              <button type="button" className="btn btn-secondary" onClick={handlePreviousStep}>
                Back
              </button>
            ) : (
              <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(false)}>
                Cancel
              </button>
            )}

            {enrollStep < 3 ? (
              <button type="button" className="btn btn-primary" onClick={handleNextStep}>
                Next Step
              </button>
            ) : (
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Enrolling..." : "Confirm Enrollment"}
              </button>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        title="Assign Student to Class"
        subtitle={
          assignTarget
            ? `Select a class for ${assignTarget.firstName} ${assignTarget.lastName}`
            : ""
        }
        onClose={() => setAssignTarget(null)}
      >
        <form onSubmit={handleAssignClass} className="modal-form">
          <label className="field">
            <span>Class *</span>
            <select
              required
              value={assignClassId}
              onChange={(e) => setAssignClassId(e.target.value)}
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.className} ({c.classCode}) — {c.academicYear}
                </option>
              ))}
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setAssignTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Assignment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
