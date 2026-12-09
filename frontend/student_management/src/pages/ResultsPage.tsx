import React, { useEffect, useState } from "react"
import { Award, CalendarClock, Plus, Search } from "lucide-react"
import {
  createExam,
  createResult,
  getClasses,
  getExams,
  getResults,
  getStudents,
  getSubjects,
  updateExamStatus,
  type AuthUser,
  type ClassItem,
  type ExamItem,
  type ResultItem,
  type StudentItem,
  type SubjectItem,
} from "../api/client"
import { Modal } from "../components/Modal"

type Tab = "results" | "schedule"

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

const emptyExamForm = {
  title: "",
  subject: "",
  examType: "Mid",
  classId: "",
  examDate: "",
  startTime: "09:00",
  endTime: "11:00",
  duration: "120",
  totalMark: "100",
  passMark: "50",
  instruction: "",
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
  const [tab, setTab] = useState<Tab>("results")
  const [results, setResults] = useState<ResultItem[]>([])
  const [exams, setExams] = useState<ExamItem[]>([])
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
  const [examModalOpen, setExamModalOpen] = useState(false)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyResultForm)
  const [examForm, setExamForm] = useState(emptyExamForm)

  const canRecord = user.role === "Admin" || user.role === "Teacher"

  useEffect(() => {
    async function loadResultsPage() {
      try {
        const [resultsRes, examsRes, classesRes, subjectsRes] = await Promise.all([
          getResults({ search: search.trim(), classId: classFilter, subjectId: subjectFilter }),
          getExams({ search: search.trim(), classId: classFilter }),
          getClasses(),
          getSubjects(),
        ])

        setResults(resultsRes.results)
        setExams(examsRes.exams)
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

  function reloadData() {
    setRefreshCount((count) => count + 1)
  }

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
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not save result")
    } finally {
      setSaving(false)
    }
  }

  async function handleScheduleExam(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createExam({
        ...examForm,
        duration: Number(examForm.duration) || 60,
        totalMark: Number(examForm.totalMark) || 100,
        passMark: Number(examForm.passMark) || 50,
      })
      setExamModalOpen(false)
      setExamForm(emptyExamForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not schedule exam")
    } finally {
      setSaving(false)
    }
  }

  async function handleExamStatusChange(examId: string, nextStatus: string) {
    try {
      await updateExamStatus(examId, nextStatus)
      reloadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update exam status")
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>{user.role === "Student" ? "My Exams & Results" : "Exams & Results"}</h1>
          <p>
            {user.role === "Student" || user.role === "Guardian"
              ? "View upcoming examination timetables, scores, and letter grades."
              : "Schedule examinations, track exam statuses, and record student scores."}
          </p>
        </div>
        {canRecord && (
          <div className="hero-actions">
            {tab === "results" ? (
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
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setExamModalOpen(true)
                }}
              >
                <Plus size={16} /> Schedule Exam
              </button>
            )}
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="chip-group">
          <button
            type="button"
            className={`chip ${tab === "results" ? "active" : ""}`}
            onClick={() => setTab("results")}
          >
            <Award size={14} /> Results ({results.length})
          </button>
          <button
            type="button"
            className={`chip ${tab === "schedule" ? "active" : ""}`}
            onClick={() => setTab("schedule")}
          >
            <CalendarClock size={14} /> Exam Schedule ({exams.length})
          </button>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student, subject, or exam title..."
          />
        </div>
        {user.role !== "Student" && (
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
        )}
        {tab === "results" && (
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
        )}
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <div className="panel">Loading records...</div>
      ) : tab === "results" ? (
        results.length === 0 ? (
          <div className="panel empty-state">
            <Award size={28} />
            <strong>No examination results found</strong>
            <span>
              {canRecord
                ? "Click Record Score to publish a student's examination result."
                : "Results published by teachers will appear here."}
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
        )
      ) : exams.length === 0 ? (
        <div className="panel empty-state">
          <CalendarClock size={28} />
          <strong>No exams scheduled yet</strong>
          <span>
            {canRecord
              ? "Click Schedule Exam to publish an upcoming exam date and time."
              : "Upcoming examination dates will appear here."}
          </span>
        </div>
      ) : (
        <div className="card-grid">
          {exams.map((ex) => (
            <article key={ex.id} className="record-card">
              <div className="record-card-top">
                <div>
                  <span className="code-tag">{ex.examType}</span>
                  <h3>{ex.title}</h3>
                  <p>{ex.subject}</p>
                </div>
                <span className={`status-pill ${ex.status === "Cancelled" ? "inactive" : "active"}`}>
                  {ex.status}
                </span>
              </div>
              <div className="record-meta">
                <div>
                  <span>Class</span>
                  <strong>{ex.class ? `${ex.class.className} (${ex.class.classCode})` : "—"}</strong>
                </div>
                <div>
                  <span>Date &amp; Time</span>
                  <strong>
                    {new Date(ex.examDate).toLocaleDateString()} · {ex.startTime} – {ex.endTime}
                  </strong>
                </div>
                <div>
                  <span>Marks (Pass)</span>
                  <strong className="mono">
                    {ex.totalMark} ({ex.passMark})
                  </strong>
                </div>
              </div>
              {canRecord && (
                <div className="record-card-actions">
                  <select
                    className="filter-select"
                    value={ex.status}
                    onChange={(e) => handleExamStatusChange(ex.id, e.target.value)}
                    aria-label="Change exam status"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              )}
            </article>
          ))}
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

      <Modal
        open={examModalOpen}
        title="Schedule Examination"
        subtitle="Set the exam date, timing, and passing threshold."
        onClose={() => setExamModalOpen(false)}
      >
        <form onSubmit={handleScheduleExam} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}

          <div className="two-col">
            <label className="field">
              <span>Exam Title *</span>
              <input
                type="text"
                required
                maxLength={50}
                placeholder="e.g., First Term Mid"
                value={examForm.title}
                onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Subject *</span>
              <input
                type="text"
                required
                placeholder="e.g., Mathematics"
                value={examForm.subject}
                onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })}
              />
            </label>
          </div>

          <div className="two-col">
            <label className="field">
              <span>Class *</span>
              <select
                required
                value={examForm.classId}
                onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })}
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
              <span>Exam Type</span>
              <select
                value={examForm.examType}
                onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}
              >
                <option value="Mid">Mid</option>
                <option value="Final">Final</option>
                <option value="Quiz">Quiz</option>
                <option value="Others">Others</option>
              </select>
            </label>
          </div>

          <div className="three-col">
            <label className="field">
              <span>Exam Date *</span>
              <input
                type="date"
                required
                value={examForm.examDate}
                onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Start Time *</span>
              <input
                type="time"
                required
                value={examForm.startTime}
                onChange={(e) => setExamForm({ ...examForm, startTime: e.target.value })}
              />
            </label>
            <label className="field">
              <span>End Time *</span>
              <input
                type="time"
                required
                value={examForm.endTime}
                onChange={(e) => setExamForm({ ...examForm, endTime: e.target.value })}
              />
            </label>
          </div>

          <div className="three-col">
            <label className="field">
              <span>Duration (mins) *</span>
              <input
                type="number"
                required
                min={1}
                value={examForm.duration}
                onChange={(e) => setExamForm({ ...examForm, duration: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Total Mark *</span>
              <input
                type="number"
                required
                min={1}
                value={examForm.totalMark}
                onChange={(e) => setExamForm({ ...examForm, totalMark: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Pass Mark *</span>
              <input
                type="number"
                required
                min={0}
                value={examForm.passMark}
                onChange={(e) => setExamForm({ ...examForm, passMark: e.target.value })}
              />
            </label>
          </div>

          <label className="field">
            <span>Instructions (optional)</span>
            <input
              type="text"
              placeholder="e.g., Bring scientific calculators"
              value={examForm.instruction}
              onChange={(e) => setExamForm({ ...examForm, instruction: e.target.value })}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setExamModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Scheduling..." : "Schedule Exam"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
