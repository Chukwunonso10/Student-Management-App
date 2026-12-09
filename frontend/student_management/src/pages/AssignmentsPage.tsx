import React, { useEffect, useState } from "react"
import { Calendar, ClipboardList, Plus, Search } from "lucide-react"
import {
  createAssignment,
  getAssignments,
  getClasses,
  getSubjects,
  type AssignmentItem,
  type AuthUser,
  type ClassItem,
  type SubjectItem,
} from "../api/client"
import { Modal } from "../components/Modal"

const emptyAssignmentForm = {
  title: "",
  type: "Homework",
  score: "100",
  submissionType: "ONLINE_FILE",
  allowedFileType: "pdf",
  classId: "",
  subjectId: "",
  dueDate: "",
  instructions: "",
}

export function AssignmentsPage({ user }: { user: AuthUser }) {
  const [assignments, setAssignments] = useState<AssignmentItem[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [search, setSearch] = useState("")
  const [classFilter, setClassFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState(emptyAssignmentForm)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)

  const canManage = user.role === "Admin" || user.role === "Teacher"

  useEffect(() => {
    async function loadAssignmentsPage() {
      try {
        const [assignmentsRes, classesRes, subjectsRes] = await Promise.all([
          getAssignments({
            search: search.trim(),
            classId: classFilter,
            type: typeFilter,
          }),
          getClasses(),
          getSubjects(),
        ])
        setAssignments(assignmentsRes.assignments)
        setClasses(classesRes.classes)
        setSubjects(subjectsRes.subjects)
        setError("")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load assignments")
      } finally {
        setLoading(false)
      }
    }

    loadAssignmentsPage()
  }, [search, classFilter, typeFilter, refreshCount])

  async function handleCreateAssignment(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createAssignment({
        ...form,
        score: Number(form.score) || 100,
      })
      setModalOpen(false)
      setForm(emptyAssignmentForm)
      setRefreshCount((count) => count + 1)
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create assignment")
    } finally {
      setSaving(false)
    }
  }

  function formatDueDate(dateValue: string | null) {
    if (!dateValue) return "No due date"
    return new Date(dateValue).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>Assignments &amp; Coursework</h1>
          <p>Browse coursework tasks, submission formats, and grading weights.</p>
        </div>

        {canManage && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setModalError("")
              setModalOpen(true)
            }}
          >
            <Plus size={16} /> New Assignment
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
            placeholder="Search assignments by title or subject..."
          />
        </div>
        {user.role !== "Student" && (
          <select
            className="filter-select"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
          >
            <option value="all">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.className}
              </option>
            ))}
          </select>
        )}
        <select
          className="filter-select"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All Types</option>
          <option value="Homework">Homework</option>
          <option value="project">Project</option>
          <option value="lab">Lab</option>
          <option value="quiz">Quiz</option>
          <option value="Essay">Essay</option>
          <option value="Group Work">Group Work</option>
        </select>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <div className="panel">Loading assignments...</div>
      ) : assignments.length === 0 ? (
        <div className="panel empty-state">
          <ClipboardList size={28} />
          <strong>No assignments posted yet</strong>
          <span>
            {canManage
              ? "Click New Assignment to publish coursework for a class."
              : "Coursework published by your teachers will appear here."}
          </span>
        </div>
      ) : (
        <div className="card-grid">
          {assignments.map((a) => (
            <article key={a.id} className="record-card">
              <div className="record-card-top">
                <div>
                  <span className="code-tag">{a.type}</span>
                  <h3>{a.title}</h3>
                </div>
                <span className="status-pill active">{a.score} pts</span>
              </div>

              {a.instructions && <p className="card-copy">{a.instructions}</p>}

              <div className="record-meta">
                <div>
                  <span>Class / Subject</span>
                  <strong>
                    {a.class?.className || "All"} · {a.subject?.name || "General"}
                  </strong>
                </div>
                <div>
                  <span>Submission</span>
                  <strong>
                    {a.submissionType.replace("_", " ")} ({a.allowedFileType.toUpperCase()})
                  </strong>
                </div>
                <div>
                  <span>Due Date</span>
                  <strong className="inline-icon-text">
                    <Calendar size={13} /> {formatDueDate(a.dueDate)}
                  </strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Create Assignment"
        subtitle="Publish coursework instructions and submission rules."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateAssignment} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}

          <label className="field">
            <span>Title *</span>
            <input
              type="text"
              required
              placeholder="e.g., Algebra Problem Set 4"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <div className="three-col">
            <label className="field">
              <span>Type</span>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="Homework">Homework</option>
                <option value="project">Project</option>
                <option value="lab">Lab</option>
                <option value="quiz">Quiz</option>
                <option value="Essay">Essay</option>
                <option value="Group Work">Group Work</option>
              </select>
            </label>
            <label className="field">
              <span>Max Score (0-100)</span>
              <input
                type="number"
                min={0}
                max={100}
                value={form.score}
                onChange={(e) => setForm({ ...form, score: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Due Date</span>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </label>
          </div>

          <div className="two-col">
            <label className="field">
              <span>Class (optional)</span>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
              >
                <option value="">All / General</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.className} ({c.classCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Subject (optional)</span>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="two-col">
            <label className="field">
              <span>Submission Format</span>
              <select
                value={form.submissionType}
                onChange={(e) => setForm({ ...form, submissionType: e.target.value })}
              >
                <option value="ONLINE_FILE">Online File</option>
                <option value="ONLINE_TEXT">Online Text</option>
                <option value="EXTERNAL_URL">External URL</option>
                <option value="IN_PERSON">In Person</option>
              </select>
            </label>
            <label className="field">
              <span>Allowed File Type</span>
              <select
                value={form.allowedFileType}
                onChange={(e) => setForm({ ...form, allowedFileType: e.target.value })}
              >
                <option value="pdf">PDF</option>
                <option value="docx">DOCX</option>
                <option value="zip">ZIP</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Instructions (optional)</span>
            <textarea
              rows={3}
              placeholder="Write instructions for students..."
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Publishing..." : "Create Assignment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
