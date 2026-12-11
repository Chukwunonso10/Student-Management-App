import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  GraduationCap,
  ShieldCheck,
  Users,
} from "lucide-react"
import { getPublicOverview, type AuthUser, type PublicOverviewResponse } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface LandingPageProps {
  user: AuthUser | null
}

export function LandingPage({ user }: LandingPageProps) {
  const [summary, setSummary] = useState<PublicOverviewResponse | null>(null)

  useEffect(() => {
    async function loadSummary() {
      try {
        const res = await getPublicOverview()
        setSummary(res)
      } catch {
        setSummary(null)
      }
    }

    loadSummary()
  }, [])

  const stats = summary?.stats || {
    studentCount: 0,
    teacherCount: 0,
    classCount: 0,
    subjectCount: 0,
    courseCount: 0,
    eventCount: 0,
  }

  return (
    <PublicShell user={user} darkHeader>
      <div className="landing-hero-wrap home-hero-pad">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="hero-eyebrow">
              <GraduationCap size={14} /> School Academic Portal
            </span>
            <h1>
              Manage classes, attendance, and <span>grades</span> in one place.
            </h1>
            <p>
              Keep student records, class rosters, coursework, and examination results organized for
              administrators, teachers, students, and guardians.
            </p>
            <div className="hero-actions">
              <Link to={user ? "/dashboard" : "/login"} className="btn btn-gold">
                {user ? "Open Dashboard" : "Sign In to Portal"} <ArrowRight size={16} />
              </Link>
              <Link to="/programs" className="btn btn-ghost-light">
                Our Programs
              </Link>
            </div>

            <div className="hero-metrics">
              <div>
                <strong className="mono">{stats.studentCount}</strong>
                <span>Enrolled Students</span>
              </div>
              <div>
                <strong className="mono">{stats.classCount}</strong>
                <span>Active Classes</span>
              </div>
              <div>
                <strong className="mono">{stats.teacherCount}</strong>
                <span>Teaching Staff</span>
              </div>
            </div>
          </div>

          <div className="landing-bento">
            <div className="bento-tile amber">
              <Award size={26} />
              <h3>Exam Results</h3>
              <p>Automatic A–F grading and class pass-rate summaries across subjects.</p>
            </div>
            <div className="bento-tile glass">
              <Users size={26} />
              <h3>School Directory</h3>
              <p>Search students, guardians, and teachers across classes in seconds.</p>
            </div>
            <div className="bento-tile cobalt">
              <BookOpen size={26} />
              <h3>Classes &amp; Courses</h3>
              <p>{stats.courseCount} active courses and {stats.subjectCount} subjects available.</p>
            </div>
            <div className="bento-tile cream">
              <ShieldCheck size={26} />
              <h3>Role Access</h3>
              <p>Dedicated portals for Admin, Teacher, Student, and Guardian accounts.</p>
            </div>
          </div>
        </section>
      </div>

      <section id="features" className="landing-section">
        <div className="landing-section-head">
          <span className="section-tag">PORTAL FEATURES</span>
          <h2>Tools for daily school administration</h2>
        </div>
        <div className="landing-cards">
          <article className="landing-card">
            <div className="landing-card-icon blue">
              <GraduationCap size={20} />
            </div>
            <h3>Student &amp; Guardian Records</h3>
            <p>Register students, assign classes, link guardians to their wards, and track attendance.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon amber">
              <BookOpen size={20} />
            </div>
            <h3>Classes, Courses &amp; Tasks</h3>
            <p>Organize class schedules, courses, assignments, and exams from one workspace.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon emerald">
              <Award size={20} />
            </div>
            <h3>Scoped Student Access</h3>
            <p>Students view only their assigned class, subjects, coursework, and published scores.</p>
          </article>
        </div>
      </section>

      <section id="campuses" className="landing-campuses">
        <div className="landing-section-head light">
          <span className="section-tag dark">ACADEMICS</span>
          <h2>Current Classes &amp; Courses</h2>
        </div>

        {!summary || (summary.classes.length === 0 && summary.courses.length === 0) ? (
          <div className="campus-grid">
            <div className="campus-col">
              <div className="campus-head">
                <Building2 size={18} />
                <div>
                  <strong>No classes or courses added yet</strong>
                  <span>Staff can add classes and courses inside the portal</span>
                </div>
              </div>
              <div className="campus-item">Classes and courses added by school staff will appear here.</div>
            </div>
          </div>
        ) : (
          <div id="programs" className="campus-grid">
            {summary.classes.slice(0, 3).map((cls) => (
              <div key={cls.id} className="campus-col">
                <div className="campus-head">
                  <Building2 size={18} />
                  <div>
                    <strong>{cls.className}</strong>
                    <span>{cls.classCode} · {cls.academicYear}</span>
                  </div>
                </div>
                <div className="campus-item">
                  {cls.grade !== null ? `Grade ${cls.grade}` : "Active School Class"}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  )
}
