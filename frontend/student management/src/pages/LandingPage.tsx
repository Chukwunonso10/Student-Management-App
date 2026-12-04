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
import type { AuthUser } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface LandingPageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

export function LandingPage({ user, backendStatus }: LandingPageProps) {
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
              Scholaris brings together student records, class enrollments, teaching staff, and
              examination analytics in one streamlined portal built for clarity and speed.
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
                <strong>3 Portals</strong>
                <span>Admin, Teacher &amp; Student</span>
              </div>
              <div>
                <strong>Instant</strong>
                <span>Auto-graded transcripts</span>
              </div>
              <div>
                <strong>Live Sync</strong>
                <span>Real-time class rosters</span>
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
              <p>Search students, filter classes, and manage enrollments in seconds.</p>
            </div>
            <div className="bento-tile cobalt">
              <BookOpen size={26} />
              <h3>Classes &amp; Subjects</h3>
              <p>Structured curriculum mapping linking teachers directly to classrooms.</p>
            </div>
            <div className="bento-tile cream">
              <ShieldCheck size={26} />
              <h3>Role Security</h3>
              <p>JWT-protected routes tailored to administrators, teachers, and students.</p>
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
            <h3>Student Enrollment &amp; Search</h3>
            <p>Guided student onboarding, class assignment, and instant filtering by status or cohort.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon amber">
              <BookOpen size={20} />
            </div>
            <h3>Class &amp; Subject Catalog</h3>
            <p>Organize academic terms, assign lead teachers, and track class capacity at a glance.</p>
          </article>
          <article className="landing-card">
            <div className="landing-card-icon emerald">
              <Award size={20} />
            </div>
            <h3>Examination Transcripts</h3>
            <p>Record scores with live grade previews while students view only their own published results.</p>
          </article>
        </div>
      </section>

      <section id="campuses" className="landing-campuses">
        <div className="landing-section-head light">
          <span className="section-tag dark">ACADEMIC TRACKS</span>
          <h2>Structured from Foundation to Senior Scholars</h2>
        </div>
        <div id="programs" className="campus-grid">
          <div className="campus-col">
            <div className="campus-head">
              <Building2 size={18} />
              <div>
                <strong>Junior Academy</strong>
                <span>Grades 1 – 6</span>
              </div>
            </div>
            <div className="campus-item">Core Literacy &amp; Numeracy</div>
            <div className="campus-item">Foundational Science Labs</div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <Building2 size={18} />
              <div>
                <strong>Middle School</strong>
                <span>Grades 7 – 9</span>
              </div>
            </div>
            <div className="campus-item">STEM &amp; Digital Computing</div>
            <div className="campus-item">Humanities &amp; Languages</div>
          </div>
          <div className="campus-col">
            <div className="campus-head">
              <Building2 size={18} />
              <div>
                <strong>Senior College</strong>
                <span>Grades 10 – 12</span>
              </div>
            </div>
            <div className="campus-item">Advanced Sciences &amp; Calculus</div>
            <div className="campus-item">University Prep &amp; Seminars</div>
          </div>
        </div>
      </section>
    </PublicShell>
  )
}
