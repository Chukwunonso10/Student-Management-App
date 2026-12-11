import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Award, Compass, HeartHandshake, Lightbulb, ShieldCheck, Users } from "lucide-react"
import { getPublicOverview, type AuthUser, type PublicOverviewResponse } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
}

const values = [
  {
    icon: Lightbulb,
    tone: "blue",
    title: "Structured Learning",
    desc: "Core literacy and STEM subjects paired with regular assignments across every grade.",
  },
  {
    icon: HeartHandshake,
    tone: "amber",
    title: "Student Support",
    desc: "Teachers and guardians stay informed on attendance, coursework, and academic progress.",
  },
  {
    icon: ShieldCheck,
    tone: "emerald",
    title: "Clear Progress",
    desc: "Consistent exam schedules and term-by-term grading keep everyone aligned.",
  },
]

export function AboutPage({ user }: PageProps) {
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

  const milestones = [
    { metric: `${stats.classCount}`, label: "Active Classes" },
    { metric: `${stats.teacherCount}`, label: "Teachers" },
    { metric: `${stats.studentCount}`, label: "Students" },
    { metric: `${stats.courseCount}`, label: "Courses" },
  ]

  return (
    <PublicShell user={user} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <Compass size={14} /> About Our School
          </span>
          <h1>Connected records for teachers, students, and families.</h1>
          <p>
            Scholaris brings class management, attendance tracking, and exam reporting together so
            administrators, teachers, guardians, and students stay up to date.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="milestones-grid">
          {milestones.map((m) => (
            <div key={m.label} className="milestone-card">
              <strong className="mono">{m.metric}</strong>
              <span>{m.label}</span>
            </div>
          ))}
        </div>

        <div className="about-split">
          <div className="panel about-story">
            <span className="section-tag">OUR MISSION</span>
            <h2>Simple tools for daily teaching and student records</h2>
            <p>
              By centralizing class rosters, subject assignments, attendance, and examination
              grades, teachers spend less time on paperwork and families can follow student progress
              throughout the term.
            </p>
            <div className="hero-actions">
              <Link to="/programs" className="btn btn-primary">
                Explore Programs <ArrowRight size={15} />
              </Link>
              <Link to="/contact" className="btn btn-secondary">
                Contact Admissions
              </Link>
            </div>
          </div>

          <div className="panel about-story accent">
            <div className="about-highlight">
              <Award size={22} />
              <div>
                <strong>Term Grading System</strong>
                <span>Standardized A–F grading and term-by-term result tracking.</span>
              </div>
            </div>
            <div className="about-highlight">
              <Users size={22} />
              <div>
                <strong>Connected Classrooms</strong>
                <span>Students, teachers, guardians, and courses organized by class.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section tight-top">
        <div className="landing-section-head">
          <span className="section-tag">CORE VALUES</span>
          <h2>Principles that guide our school</h2>
        </div>
        <div className="landing-cards">
          {values.map((v) => {
            const Icon = v.icon
            return (
              <article key={v.title} className="landing-card">
                <div className={`landing-card-icon ${v.tone}`}>
                  <Icon size={20} />
                </div>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </article>
            )
          })}
        </div>
      </section>
    </PublicShell>
  )
}
