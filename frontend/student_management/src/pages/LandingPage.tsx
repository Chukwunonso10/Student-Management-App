import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react"
import { getPublicOverview, type AuthUser, type PublicOverviewResponse } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface LandingPageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

export function LandingPage({ user, backendStatus }: LandingPageProps) {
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
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <div className="landing-hero-wrap home-hero-pad">
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <span className="hero-eyebrow">
              <Sparkles size={14} /> Modern Academic Management
            </span>
            <h1>
              Building Brighter Futures Through <span>Connected</span> Learning.
            </h1>
            <p>
              Scholaris brings together student records, class enrollments, teaching staff,
              guardians, and examination analytics in one streamlined portal.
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
              <h3>Exam Analytics</h3>
              <p>Automated A–F grading and instant pass-rate insights across subjects.</p>
            </div>
            <div className="bento-tile glass">
              <Users size={26} />
              <h3>Unified Directory</h3>
              <p>Manage students, guardians, and teachers with live MongoDB search.</p>
            </div>
            <div className="bento-tile cobalt">
              <BookOpen size={26} />
              <h3>Classes &amp; Courses</h3>
              <p>{stats.courseCount} active courses and {stats.subjectCount} subjects in catalog.</p>
            </div>
            <div className="bento-tile cream">
              <ShieldCheck size={26} />
              <h3>Role Security</h3>
              <p>JWT-protected portals for Admin, Teacher, Student, and Guardian accounts.</p>
            </div>
          </div>
        </section>
      </div>

      <section id="features" className="landing-section">
        <div className="landing-section-head">
          <span className="section-tag">PORTAL CAPABILITIES</span>
          <h2>Everything needed to run a modern school</h2>
        </div>
        <div className="landing-cards">
          <article className="landing-card">
            <div className="landing-card-icon blue">
              <GraduationCap size={20} />
            </div>
            <h3>Student &amp; Guardian Portal</h3>
            <p>Guided student onboarding, class assignment, guardian ward linking, and daily attendance.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon amber">
              <BookOpen size={20} />
            </div>
            <h3>Classes, Courses &amp; Tasks</h3>
            <p>Organize academic classes, courses, assignments, and exams directly from the portal.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon emerald">
              <Award size={20} />
            </div>
            <h3>Scoped Examination Access</h3>
            <p>Students see only their own class, subjects, and published results after sign-in.</p>
          </article>
        </div>
      </section>

      <section id="campuses" className="landing-campuses">
        <div className="landing-section-head light">
          <span className="section-tag dark">LIVE ACADEMIC CATALOG</span>
          <h2>Active Classes &amp; Courses</h2>
        </div>

        {!summary || (summary.classes.length === 0 && summary.courses.length === 0) ? (
          <div className="campus-grid">
            <div className="campus-col">
              <div className="campus-head">
                <Building2 size={18} />
                <div>
                  <strong>No classes or courses created yet</strong>
                  <span>Sign in as Admin to create classes and courses</span>
                </div>
              </div>
              <div className="campus-item">Classes and courses added in the portal appear here live.</div>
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
                  {cls.grade !== null ? `Grade ${cls.grade}` : "Active School Cohort"}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicShell>
  )
}
