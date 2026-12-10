import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, BookMarked, BookOpen, GraduationCap, Layers } from "lucide-react"
import { getPublicOverview, type AuthUser, type PublicOverviewResponse } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

export function ProgramsPage({ user, backendStatus }: PageProps) {
  const [data, setData] = useState<PublicOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadPrograms() {
      try {
        const res = await getPublicOverview()
        setData(res)
      } catch {
        setData(null)
      } finally {
        setLoading(false)
      }
    }

    loadPrograms()
  }, [])

  const courses = data?.courses || []
  const classes = data?.classes || []

  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <BookOpen size={14} /> Academic Programs
          </span>
          <h1>Live courses and class cohorts from our school catalog.</h1>
          <p>
            Every active class and course created in the Scholaris database appears here
            automatically.
          </p>
        </div>
      </section>

      <section className="landing-section">
        {loading ? (
          <div className="panel">Loading catalog from database...</div>
        ) : courses.length === 0 && classes.length === 0 ? (
          <div className="panel empty-state">
            <BookMarked size={28} />
            <strong>No courses or classes published yet</strong>
            <span>Sign in as an Administrator to add classes, courses, and subjects to the database.</span>
          </div>
        ) : (
          <div className="landing-cards">
            {courses.map((course) => (
              <article key={course.id} className="landing-card program-card">
                <span className="code-tag mono">{course.courseCode} · {course.courseType}</span>
                <h3>{course.courseName}</h3>
                <p>Active curriculum course tracked inside the Scholaris academic workspace.</p>
              </article>
            ))}

            {classes.map((cls) => (
              <article key={cls.id} className="landing-card program-card">
                <span className="code-tag mono">{cls.classCode} · {cls.academicYear}</span>
                <h3>{cls.className}</h3>
                <p>
                  {cls.grade !== null ? `Grade ${cls.grade} cohort` : "Active school class"} managed
                  with assigned teachers and subjects.
                </p>
              </article>
            ))}
          </div>
        )}

        <div className="panel cta-strip">
          <div>
            <h3>Manage Classes &amp; Courses Live</h3>
            <p>Sign in to view your class, subject assignments, and student rosters.</p>
          </div>
          <Link to={user ? "/academics" : "/login"} className="btn btn-primary">
            {user ? "Open Classes & Courses" : "Sign In to Portal"} <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="landing-campuses">
        <div className="landing-section-head light">
          <span className="section-tag dark">PORTAL METRICS</span>
          <h2>Live Academic Totals</h2>
        </div>
        <div className="campus-grid">
          <div className="campus-col">
            <div className="campus-head">
              <GraduationCap size={18} />
              <div><strong>{data?.stats.classCount ?? 0} Classes</strong><span>Active cohorts</span></div>
            </div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <Layers size={18} />
              <div><strong>{data?.stats.courseCount ?? 0} Courses</strong><span>Core, Elective &amp; Optional</span></div>
            </div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <BookOpen size={18} />
              <div><strong>{data?.stats.subjectCount ?? 0} Subjects</strong><span>Assigned curriculum</span></div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
