import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowRight, Award, Compass, HeartHandshake, Lightbulb, ShieldCheck, Users } from "lucide-react"
import { getPublicOverview, type AuthUser, type PublicOverviewResponse } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

const values = [
  {
    icon: Lightbulb,
    tone: "blue",
    title: "Curiosity & Rigor",
    desc: "We pair foundational literacy and STEM mastery with inquiry-led projects in every grade.",
  },
  {
    icon: HeartHandshake,
    tone: "amber",
    title: "Inclusive Community",
    desc: "Every learner receives structured mentorship from teachers and transparent progress tracking.",
  },
  {
    icon: ShieldCheck,
    tone: "emerald",
    title: "Accountable Progress",
    desc: "Continuous assessments and clear examination records keep students, guardians, and staff aligned.",
  },
]

export function AboutPage({ user, backendStatus }: PageProps) {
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
    { metric: `${stats.classCount}`, label: "Active Classes in Database" },
    { metric: `${stats.teacherCount}`, label: "Registered Teachers" },
    { metric: `${stats.studentCount}`, label: "Enrolled Students" },
    { metric: `${stats.courseCount}`, label: "Active Courses" },
  ]

  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <Compass size={14} /> About Scholaris Academy
          </span>
          <h1>Shaping confident scholars through clarity, mentorship &amp; modern tools.</h1>
          <p>
            Scholaris Academy combines high academic standards with a unified digital school
            portal—connecting administrators, teachers, guardians, and students in real time.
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
            <h2>Built for modern teaching and transparent student growth</h2>
            <p>
              Our educators focus on personalized instruction rather than paperwork. By centralizing
              class rosters, subject assignments, attendance, and examination grading inside Scholaris,
              staff and families stay aligned on live database records.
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
                <strong>Academic Excellence Framework</strong>
                <span>Standardized A–F grading and term-by-term performance tracking.</span>
              </div>
            </div>
            <div className="about-highlight">
              <Users size={22} />
              <div>
                <strong>Connected Classrooms</strong>
                <span>Students, teachers, guardians, and courses linked cleanly in MongoDB.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section tight-top">
        <div className="landing-section-head">
          <span className="section-tag">CORE VALUES</span>
          <h2>Principles that guide our campus</h2>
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
