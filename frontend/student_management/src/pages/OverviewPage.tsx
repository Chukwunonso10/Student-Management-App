import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Award, BookOpen, Calendar, GraduationCap, Megaphone, Users } from "lucide-react"
import {
  getAnnouncements,
  getClasses,
  getEvents,
  getExams,
  getOverview,
  type AnnouncementItem,
  type AuthUser,
  type ClassItem,
  type EventItem,
  type ExamItem,
  type OverviewResponse,
} from "../api/client"

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return "GOOD MORNING"
  if (hour < 18) return "GOOD AFTERNOON"
  return "GOOD EVENING"
}

function getKpiCards(role: string, stats: OverviewResponse["stats"]) {
  if (role === "Student") {
    return [
      { label: "My Class", value: stats.classCount, sub: stats.classCount ? "Assigned cohort" : "Not assigned yet", tone: "teal", icon: BookOpen, to: "/academics" },
      { label: "Assignments", value: stats.assignmentCount ?? 0, sub: "Class coursework", tone: "indigo", icon: Users, to: "/assignments" },
      { label: "Exams Recorded", value: stats.resultCount, sub: "Published scores", tone: "amber", icon: Award, to: "/results" },
      { label: "Average Score", value: `${stats.avgPercentage}%`, sub: "Overall performance", tone: "emerald", icon: GraduationCap, to: "/results" },
    ]
  }

  if (role === "Guardian") {
    return [
      { label: "Linked Wards", value: stats.studentCount, sub: "Students under care", tone: "teal", icon: GraduationCap, to: "/students" },
      { label: "Upcoming Exams", value: stats.examCount ?? 0, sub: "School schedule", tone: "indigo", icon: Calendar, to: "/results" },
      { label: "Notices & Events", value: (stats.announcementCount ?? 0) + (stats.eventCount ?? 0), sub: "Campus updates", tone: "amber", icon: BookOpen, to: "/campus" },
      { label: "Ward Pass Rate", value: `${stats.passRate}%`, sub: `${stats.resultCount} graded entries`, tone: "emerald", icon: Award, to: "/results" },
    ]
  }

  return [
    { label: "Total Students", value: stats.studentCount, sub: "Enrolled learners", tone: "teal", icon: GraduationCap, to: "/students" },
    { label: "Teaching Staff", value: stats.teacherCount, sub: `${stats.guardianCount ?? 0} guardians registered`, tone: "indigo", icon: Users, to: "/academics" },
    { label: "Classes & Courses", value: `${stats.classCount} / ${stats.courseCount ?? stats.subjectCount}`, sub: "Academic structure", tone: "amber", icon: BookOpen, to: "/academics" },
    { label: "Exam Pass Rate", value: `${stats.passRate}%`, sub: `${stats.resultCount} graded entries`, tone: "emerald", icon: Award, to: "/results" },
  ]
}

export function OverviewPage({ user }: { user: AuthUser }) {
  const [data, setData] = useState<OverviewResponse | null>(null)
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [exams, setExams] = useState<ExamItem[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [overviewRes, classesRes, examsRes, eventsRes, noticesRes] = await Promise.all([
          getOverview(),
          getClasses(),
          getExams(),
          getEvents(),
          getAnnouncements(),
        ])
        setData(overviewRes)
        setClasses(classesRes.classes || [])
        setExams(examsRes.exams || [])
        setEvents(eventsRes.events || [])
        setAnnouncements(noticesRes.announcements || [])
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load overview"
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  if (loading) return <div className="panel">Loading dashboard metrics...</div>
  if (error) return <div className="alert error">{error}</div>

  const stats = data?.stats || {
    studentCount: 0,
    teacherCount: 0,
    classCount: 0,
    subjectCount: 0,
    resultCount: 0,
    avgPercentage: 0,
    passRate: 0,
  }

  const cards = getKpiCards(user.role, stats)

  const circumference = 289
  const totalCommunity = stats.studentCount + stats.teacherCount + stats.classCount
  const safeTotal = totalCommunity > 0 ? totalCommunity : 1

  const studentArc = (stats.studentCount / safeTotal) * circumference
  const teacherArc = (stats.teacherCount / safeTotal) * circumference
  const classArc = (stats.classCount / safeTotal) * circumference

  const maxStudentsInClass = Math.max(...classes.map((c) => c.studentCount), 1)

  return (
    <div className="page-stack">
      <div className="greeting-strip">
        <div className="greeting-left">
          <span className="greeting-badge">{getGreeting()}</span>
          <span>
            Welcome back, <strong>{user.firstName} {user.lastName}</strong>
          </span>
        </div>
        <div className="hero-actions">
          {user.role !== "Student" && (
            <Link to="/students" className="btn btn-gold sm">
              {user.role === "Guardian" ? "View My Wards" : "Manage Students"} <ArrowRight size={14} />
            </Link>
          )}
          <Link to="/results" className="btn btn-ghost-light sm">
            {user.role === "Student" ? "My Results" : "Exam Results"}
          </Link>
        </div>
      </div>

      <section className="kpi-grid">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Link key={card.label} to={card.to} className={`kpi-card kpi-link tone-${card.tone}`}>
              <div className="kpi-top">
                <div className="kpi-head-group">
                  <span className="kpi-icon">
                    <Icon size={16} />
                  </span>
                  <span className="kpi-label">{card.label}</span>
                </div>
                <ArrowRight size={14} className="kpi-arrow" />
              </div>
              <div className="kpi-value mono">{card.value}</div>
              <div className="kpi-sub">{card.sub}</div>
            </Link>
          )
        })}
      </section>

      {(user.role === "Admin" || user.role === "Teacher") ? (
        <section className="analytics-grid">
          <article className="panel">
            <div className="panel-head">
              <div>
                <h2>Community Mix</h2>
                <p>Students, teachers &amp; active classes</p>
              </div>
            </div>
            <div className="donut-wrap">
              <svg viewBox="0 0 120 120" className="donut-svg" aria-label="Community mix chart">
                <circle cx="60" cy="60" r="46" fill="none" stroke="#eef2ff" strokeWidth="14" />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="14"
                  strokeDasharray={`${studentArc} ${circumference}`}
                  transform="rotate(-90 60 60)"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="14"
                  strokeDasharray={`${teacherArc} ${circumference}`}
                  strokeDashoffset={-studentArc}
                  transform="rotate(-90 60 60)"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="46"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="14"
                  strokeDasharray={`${classArc} ${circumference}`}
                  strokeDashoffset={-(studentArc + teacherArc)}
                  transform="rotate(-90 60 60)"
                />
                <text x="60" y="55" textAnchor="middle" className="donut-caption">
                  TOTAL
                </text>
                <text x="60" y="73" textAnchor="middle" className="donut-total">
                  {totalCommunity}
                </text>
              </svg>
              <div className="donut-legend">
                <div><span className="swatch blue" /> Students <strong className="mono">{stats.studentCount}</strong></div>
                <div><span className="swatch indigo" /> Teachers <strong className="mono">{stats.teacherCount}</strong></div>
                <div><span className="swatch amber" /> Classes <strong className="mono">{stats.classCount}</strong></div>
              </div>
            </div>
          </article>

          <article className="panel">
            <div className="panel-head">
              <div>
                <h2>Class Enrollment Sizes</h2>
                <p>Students assigned per class</p>
              </div>
              <Link to="/academics" className="text-link">All classes →</Link>
            </div>
            {classes.length === 0 ? (
              <div className="empty-state compact">
                <BookOpen size={24} />
                <span>Create classes in Classes &amp; Courses to see distribution.</span>
              </div>
            ) : (
              <div className="bar-list">
                {classes.slice(0, 5).map((c) => {
                  const barWidth = Math.max((c.studentCount / maxStudentsInClass) * 100, c.studentCount > 0 ? 12 : 4)
                  return (
                    <div key={c.id} className="bar-row">
                      <span className="bar-name" title={c.className}>{c.className}</span>
                      <div className="bar-track">
                        <div className="bar-fill" style={{ width: `${barWidth}%` }} />
                      </div>
                      <strong className="mono bar-num">{c.studentCount}</strong>
                    </div>
                  )
                })}
              </div>
            )}
          </article>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{user.role === "Student" ? "My Assigned Class" : "Ward Class Overview"}</h2>
              <p>
                {user.role === "Student"
                  ? "Only the class you belong to is shown here."
                  : "Classes your linked wards are currently enrolled in."}
              </p>
            </div>
            {user.role === "Student" && (
              <Link to="/academics" className="text-link">View subjects &amp; teachers →</Link>
            )}
          </div>
          {classes.length === 0 ? (
            <div className="empty-state compact">
              <BookOpen size={24} />
              <strong>Not assigned to a class yet</strong>
              <span>Ask an administrator to assign your class to unlock subjects and assignments.</span>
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
                      <span>Lead Teacher</span>
                      <strong>{c.teachers[0]?.name || "Assigned Teacher"}</strong>
                    </div>
                    <div>
                      <span>Subjects</span>
                      <strong className="mono">{stats.subjectCount}</strong>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="analytics-grid">
        <article className="panel">
          <div className="panel-head">
            <div>
              <h2>Upcoming Schedule &amp; Notices</h2>
              <p>Live exams, events, and announcements from database</p>
            </div>
            <Link to="/campus" className="text-link">Noticeboard →</Link>
          </div>

          {exams.length === 0 && events.length === 0 && announcements.length === 0 ? (
            <div className="empty-state compact">
              <Calendar size={26} />
              <strong>No scheduled exams, events, or notices yet</strong>
              <span>Scheduled exams, campus events, and announcements will appear here automatically.</span>
            </div>
          ) : (
            <div className="live-feed-list">
              {exams.slice(0, 3).map((ex) => (
                <div key={ex.id} className="live-feed-item">
                  <div>
                    <span className="code-tag">{ex.examType} Exam</span>
                    <strong>{ex.title} · {ex.subject}</strong>
                  </div>
                  <span className="muted-inline mono">
                    {new Date(ex.examDate).toLocaleDateString()} · {ex.startTime}
                  </span>
                </div>
              ))}
              {events.slice(0, 3).map((ev) => (
                <div key={ev.id} className="live-feed-item">
                  <div>
                    <span className="code-tag">Event</span>
                    <strong>{ev.title}</strong>
                  </div>
                  <span className="muted-inline mono">
                    {new Date(ev.startDate).toLocaleDateString()} · {ev.location || "Campus"}
                  </span>
                </div>
              ))}
              {announcements.slice(0, 2).map((ann) => (
                <div key={ann.id} className="live-feed-item">
                  <div>
                    <span className="code-tag inline-icon-text"><Megaphone size={11} /> {ann.category}</span>
                    <strong>{ann.title}</strong>
                  </div>
                  <span className="muted-inline">
                    {new Date(ann.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent Exam Results</h2>
              <p>Latest graded assessments</p>
            </div>
            <Link to="/results" className="text-link">View all →</Link>
          </div>

          {!data?.recentResults?.length ? (
            <div className="empty-state compact">
              <Award size={26} />
              <strong>No results recorded yet</strong>
              <span>Scores recorded on the Exam Results page will appear here.</span>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentResults.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.studentName}</strong>
                        <div className="sub-cell">{r.examTitle}</div>
                      </td>
                      <td>{r.subjectName}</td>
                      <td className="mono">
                        {r.score}/{r.totalMarks}
                      </td>
                      <td>
                        <span className={`grade-pill grade-${r.grade}`}>{r.grade}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>
    </div>
  )
}
