import { Link } from "react-router-dom"
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, Layers } from "lucide-react"
import type { AuthUser } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

const tracks = [
  {
    tag: "JUNIOR ACADEMY · GRADES 1–6",
    title: "Foundational Discovery",
    desc: "Strong habits in reading, numeracy, science exploration, and creative expression.",
    subjects: ["English & Literacy", "Core Mathematics", "Integrated Science", "Creative Arts"],
  },
  {
    tag: "MIDDLE SCHOOL · GRADES 7–9",
    title: "STEM & Analytical Thinking",
    desc: "Deepening conceptual mastery with laboratory sciences, computing, and debate.",
    subjects: ["Algebra & Geometry", "General Physics & Biology", "Digital Computing", "World History"],
  },
  {
    tag: "SENIOR COLLEGE · GRADES 10–12",
    title: "University & Career Readiness",
    desc: "Specialized subject pathways with continuous exam diagnostics and advising.",
    subjects: ["Calculus & Statistics", "Chemistry & Physics", "Computer Science", "Academic Seminar"],
  },
]

export function ProgramsPage({ user, backendStatus }: PageProps) {
  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <BookOpen size={14} /> Academic Programs
          </span>
          <h1>Structured pathways from foundational literacy to university readiness.</h1>
          <p>
            Each division combines core subjects, assigned specialist teachers, and regular
            assessments tracked directly in the Scholaris portal.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-cards">
          {tracks.map((track) => (
            <article key={track.title} className="landing-card program-card">
              <span className="code-tag mono">{track.tag}</span>
              <h3>{track.title}</h3>
              <p>{track.desc}</p>
              <ul className="program-list">
                {track.subjects.map((subj) => (
                  <li key={subj}>
                    <CheckCircle2 size={15} />
                    <span>{subj}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="panel cta-strip">
          <div>
            <h3>Manage Classes &amp; Subjects Live</h3>
            <p>Sign in to view active classes, subject assignments, and student rosters.</p>
          </div>
          <Link to={user ? "/academics" : "/login"} className="btn btn-primary">
            {user ? "Open Classes & Subjects" : "Sign In to Portal"} <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="landing-campuses">
        <div className="landing-section-head light">
          <span className="section-tag dark">ASSESSMENT MODEL</span>
          <h2>Clear grading across every term</h2>
        </div>
        <div className="campus-grid">
          <div className="campus-col">
            <div className="campus-head">
              <GraduationCap size={18} />
              <div><strong>Continuous Evaluation</strong><span>Quizzes &amp; Midterms</span></div>
            </div>
            <div className="campus-item">Regular formative feedback tracked per subject</div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <Layers size={18} />
              <div><strong>Automated Grade Scale</strong><span>A (80%+) to F (&lt;50%)</span></div>
            </div>
            <div className="campus-item">Instant letter-grade computation on score entry</div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <BookOpen size={18} />
              <div><strong>Student Visibility</strong><span>Private Role Access</span></div>
            </div>
            <div className="campus-item">Students view their own published results anytime</div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
