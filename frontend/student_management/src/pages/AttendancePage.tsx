import React, { useEffect, useState } from "react"
import { CalendarCheck, CheckCircle2 } from "lucide-react"
import {
  getAttendance,
  getClasses,
  getStudents,
  markAttendance,
  type AttendanceItem,
  type AuthUser,
  type ClassItem,
  type StudentItem,
} from "../api/client"

function getTodayInput() {
  return new Date().toISOString().slice(0, 10)
}

const statuses: ("Present" | "Absent" | "Late" | "Excused")[] = ["Present", "Absent", "Late", "Excused"]

export function AttendancePage({ user }: { user: AuthUser }) {
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [students, setStudents] = useState<StudentItem[]>([])
  const [records, setRecords] = useState<AttendanceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  const [selectedClassId, setSelectedClassId] = useState("")
  const [selectedDate, setSelectedDate] = useState(getTodayInput)
  const [draftStatus, setDraftStatus] = useState<Record<string, string>>({})
  const [draftNote, setDraftNote] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [refreshCount, setRefreshCount] = useState(0)

  const canMark = user.role === "Admin" || user.role === "Teacher"

  useEffect(() => {
    async function loadAttendanceData() {
      try {
        const classesRes = await getClasses()
        const loadedClasses: ClassItem[] = classesRes.classes || []
        setClasses(loadedClasses)

        const activeClassId = canMark
          ? selectedClassId || loadedClasses[0]?.id || ""
          : selectedClassId || "all"

        if (canMark && !selectedClassId && loadedClasses[0]?.id) {
          setSelectedClassId(loadedClasses[0].id)
        }

        const attendanceRes = await getAttendance({
          classId: activeClassId || "all",
          date: canMark ? selectedDate : "",
        })
        const loadedRecords: AttendanceItem[] = attendanceRes.records || []
        setRecords(loadedRecords)

        if (canMark && activeClassId) {
          const studentsRes = await getStudents({ classId: activeClassId })
          const roster: StudentItem[] = studentsRes.students || []
          setStudents(roster)

          const existingMap: Record<string, string> = {}
          const noteMap: Record<string, string> = {}
          for (const rec of loadedRecords) {
            if (rec.student?.id) {
              existingMap[rec.student.id] = rec.status
              noteMap[rec.student.id] = rec.note || ""
            }
          }
          for (const st of roster) {
            if (!existingMap[st.id]) existingMap[st.id] = "Present"
          }
          setDraftStatus(existingMap)
          setDraftNote(noteMap)
        }

        setError("")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load attendance")
      } finally {
        setLoading(false)
      }
    }

    loadAttendanceData()
  }, [selectedClassId, selectedDate, canMark, refreshCount])

  async function handleSaveRollCall(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedClassId || students.length === 0) return

    setError("")
    setNotice("")
    try {
      setSaving(true)
      const payloadRecords = students.map((st) => ({
        studentId: st.id,
        status: draftStatus[st.id] || "Present",
        note: draftNote[st.id] || "",
      }))
      const res = await markAttendance({
        classId: selectedClassId,
        date: selectedDate,
        records: payloadRecords,
      })
      setNotice(res.message || "Attendance saved")
      setRefreshCount((count) => count + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save attendance")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>{canMark ? "Daily Roll Call & Attendance" : "Attendance History"}</h1>
          <p>
            {canMark
              ? "Select a class and date to mark Present, Absent, Late, or Excused."
              : "Review recorded daily class attendance status."}
          </p>
        </div>
      </div>

      {canMark && (
        <div className="panel">
          {classes.length === 0 && !loading ? (
            <div className="empty-state">
              <CalendarCheck size={24} />
              <strong>No classes available</strong>
              <span>Create a class first in Classes &amp; Courses before taking roll call.</span>
            </div>
          ) : (
            <form onSubmit={handleSaveRollCall} className="modal-form">
              <div className="toolbar">
                <label className="field inline-field">
                  <span>Class</span>
                  <select
                    value={selectedClassId}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.className} ({c.classCode})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field inline-field">
                  <span>Date</span>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </label>
              </div>

              {notice && <div className="alert success">{notice}</div>}
              {error && <div className="alert error">{error}</div>}

              {students.length === 0 ? (
                <div className="empty-state">
                  <CalendarCheck size={24} />
                  <strong>No students enrolled in this class</strong>
                  <span>Assign students to this class to mark their daily attendance.</span>
                </div>
              ) : (
                <>
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Status</th>
                          <th>Note (optional)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((st) => {
                          const currentStatus = draftStatus[st.id] || "Present"
                          return (
                            <tr key={st.id}>
                              <td>
                                <strong>{st.firstName} {st.lastName}</strong>
                                <div className="sub-cell">{st.email}</div>
                              </td>
                              <td>
                                <div className="status-toggle-row">
                                  {statuses.map((statusOption) => (
                                    <button
                                      key={statusOption}
                                      type="button"
                                      className={`status-choice ${currentStatus === statusOption ? `active tone-${statusOption.toLowerCase()}` : ""}`}
                                      onClick={() => setDraftStatus({ ...draftStatus, [st.id]: statusOption })}
                                    >
                                      {statusOption}
                                    </button>
                                  ))}
                                </div>
                              </td>
                              <td>
                                <input
                                  type="text"
                                  className="compact-input"
                                  maxLength={100}
                                  placeholder="Note..."
                                  value={draftNote[st.id] || ""}
                                  onChange={(e) => setDraftNote({ ...draftNote, [st.id]: e.target.value })}
                                />
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="modal-actions">
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      <CheckCircle2 size={16} />
                      {saving ? "Saving..." : "Save Roll Call"}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      )}

      {!canMark && error && <div className="alert error">{error}</div>}

      <div className="panel table-wrap">
        <div className="panel-head">
          <h2>Recorded Attendance Log ({records.length})</h2>
        </div>

        {loading ? (
          <p className="muted-inline">Loading attendance logs...</p>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <CalendarCheck size={24} />
            <strong>No attendance records found</strong>
            <span>Marked attendance entries will show here.</span>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Student</th>
                <th>Class</th>
                <th>Status</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id}>
                  <td className="mono">{new Date(r.date).toLocaleDateString()}</td>
                  <td>{r.student?.name || "Student"}</td>
                  <td>{r.class ? `${r.class.className} (${r.class.classCode})` : "—"}</td>
                  <td>
                    <span className={`attendance-pill tone-${r.status.toLowerCase()}`}>
                      {r.status}
                    </span>
                  </td>
                  <td>{r.note || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
