import React, { useEffect, useState } from "react"
import { Award, Plus, Search } from "lucide-react"
import {
  createResult,
  getClasses,
  getResults,
  getStudents,
  getSubjects,
  type AuthUser,
  type ClassItem,
  type ResultItem,
  type StudentItem,
  type SubjectItem,
} from "../api/client"
import { Modal } from "../components/Modal"

const emptyResultForm = {
  studentId: "",
  classId: "",
  subjectId: "",
  examTitle: "",
  term: "Term 1",
  score: "",
  totalMarks: "100",
  remarks: "",
}

function calculateGradePreview(scoreText: string, totalMarksText: string) {
  const score = Number(scoreText)
  const total = Number(totalMarksText) || 100
  if (scoreText === "" || Number.isNaN(score) || total <= 0) return "—"

  const percentage = (score / total) * 100
  if (percentage >= 80) return "A"
  if (percentage >= 70) return "B"
  if (percentage >= 60) return "C"
  if (percentage >= 50) return "D"
  return "F"
}

export function ResultsPage({ user }: { user: AuthUser }) {
  const [results, setResults] = useState<ResultItem[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [subjects, setSubjects] = useState<SubjectItem[]>([])
  const [students, setStudents] = useState<StudentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [search, setSearch] = useState("")
  const [classFilter, setClassFilter] = useState("all")
  const [subjectFilter, setSubjectFilter] = useState("all")

  const [modalOpen, setModalOpen] = useState(false)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyResultForm)

  const canRecord = user.role === "Admin" || user.role === "Teacher"

  useEffect(() => {
    async function loadResultsPage() {
      try {
        const [resultsRes, classesRes, subjectsRes] = await Promise.all([
          getResults({ search: search.trim(), classId: classFilter, subjectId: subjectFilter }),
          getClasses(),
          getSubjects(),
        ])

        setResults(resultsRes.results)
        setClasses(classesRes.classes)
        setSubjects(subjectsRes.subjects)

        if (canRecord) {
          const studentsRes = await getStudents()
          setStudents(studentsRes.students)
        }
        setError("")
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load results"
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadResultsPage()
  }, [search, classFilter, subjectFilter, canRecord, refreshCount])

  function handleStudentChange(studentId: string) {
    const selectedStudent = students.find((s) => s.id === studentId)
    setForm({
      ...form,
      studentId,
      classId: selectedStudent?.class?.id || form.classId,
    })
  }

  async function handleRecord(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createResult({
        ...form,
        score: Number(form.score),
        totalMarks: Number(form.totalMarks) || 100,
      })
      setModalOpen(false)
      setForm(emptyResultForm)
      setRefreshCount((count) => count + 1)
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save result")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>{user.role === "Student" ? "My Examination Results" : "Examination Results"}</h1>
          <p>
            {user.role === "Student"
              ? "View your published exam scores and grades across subjects."
              : "Record examination scores and filter student performance."}
          </p>
        </div>
        {canRecord && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setModalError("")
              setModalOpen(true)
            }}
          >
            <Plus size={16} /> Record Score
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
            placeholder="Search by student, subject, or exam title..."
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
              {c.className}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          aria-label="Filter by subject"
        >
          <option value="all">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <div className="panel">Loading results...</div>
      ) : results.length === 0 ? (
        <div className="panel empty-state">
          <Award size={28} />
          <strong>No examination results found</strong>
          <span>
            {canRecord
              ? "Click Record Score to publish a student's examination result."
              : "Results published by your teachers will appear here."}
          </span>
        </div>
      ) : (
        <div className="panel table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {user.role !== "Student" && <th>Student</th>}
                <th>Exam</th>
                <th>Subject</th>
                <th>Class</th>
                <th>Score</th>
                <th>Grade</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id}>
                  {user.role !== "Student" && <td>{r.student?.name || "—"}</td>}
                  <td>
                    <strong>{r.examTitle}</strong>
                    <div className="sub-cell">{r.term}</div>
                  </td>
                  <td>{r.subject ? `${r.subject.name} (${r.subject.code})` : "—"}</td>
                  <td>{r.class?.className || "—"}</td>
                  <td className="mono">
                    {r.score} / {r.totalMarks}
                  </td>
                  <td>
                    <span className={`grade-pill grade-${r.grade}`}>{r.grade}</span>
                  </td>
                  <td>{r.remarks || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        title="Record Examination Score"
        subtitle="Letter grade is calculated automatically from percentage."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleRecord} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}

          <label className="field">
            <span>Student *</span>
            <select
              required
              value={form.studentId}
              onChange={(e) => handleStudentChange(e.target.value)}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.class?.className || "No Class"})
                </option>
              ))}
            </select>
          </label>

          <div className="two-col">
            <label className="field">
              <span>Class *</span>
              <select
                required
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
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
              <span>Subject *</span>
              <select
                required
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              >
                <option value="">Select subject</option>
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
              <span>Exam Title *</span>
              <input
                type="text"
                required
                placeholder="e.g., Midterm Exam"
                value={form.examTitle}
                onChange={(e) => setForm({ ...form, examTitle: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Term</span>
              <input
                type="text"
                value={form.term}
                onChange={(e) => setForm({ ...form, term: e.target.value })}
              />
            </label>
          </div>

          <div className="three-col">
            <label className="field">
              <span>Score *</span>
              <input
                type="number"
                required
                min={0}
                value={form.score}
                onChange={(e) => setForm({ ...form, score: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Total Marks *</span>
              <input
                type="number"
                required
                min={1}
                value={form.totalMarks}
                onChange={(e) => setForm({ ...form, totalMarks: e.target.value })}
              />
            </label>
            <div className="field">
              <span>Grade Preview</span>
              <div className="grade-preview mono">
                {calculateGradePreview(form.score, form.totalMarks)}
              </div>
            </div>
          </div>

          <label className="field">
            <span>Remarks (optional)</span>
            <input
              type="text"
              placeholder="e.g., Excellent work"
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Result"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
