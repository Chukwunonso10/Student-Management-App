import { useState } from "react"
import { Calendar, Cpu, Music, Sparkles, Trophy, Users } from "lucide-react"
import type { AuthUser } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

type Category = "All" | "STEM & Clubs" | "Sports" | "Arts & Leadership"

const activitiesList = [
  {
    title: "Robotics & Coding Club",
    category: "STEM & Clubs" as const,
    schedule: "Tuesdays · 3:30 PM",
    location: "Innovation Lab",
    desc: "Build autonomous robots, learn Python & web engineering, and compete in regional hackathons.",
    icon: Cpu,
    tone: "blue",
  },
  {
    title: "Track, Football & Athletics",
    category: "Sports" as const,
    schedule: "Mon & Thu · 4:00 PM",
    location: "Main Sports Complex",
    desc: "Inter-house tournaments, team conditioning, and sportsmanship coaching across all grades.",
    icon: Trophy,
    tone: "amber",
  },
  {
    title: "Debate & Student Council",
    category: "Arts & Leadership" as const,
    schedule: "Wednesdays · 3:15 PM",
    location: "Auditorium Hall",
    desc: "Public speaking, Model UN preparation, and student-led campus initiatives.",
    icon: Users,
    tone: "emerald",
  },
  {
    title: "Choir, Drama & Visual Arts",
    category: "Arts & Leadership" as const,
    schedule: "Fridays · 2:30 PM",
    location: "Creative Studio",
    desc: "Annual stage showcases, digital design workshops, and ensemble music rehearsals.",
    icon: Music,
    tone: "blue",
  },
  {
    title: "Science Olympiad Prep",
    category: "STEM & Clubs" as const,
    schedule: "Thursdays · 3:30 PM",
    location: "Chemistry & Physics Wing",
    desc: "Hands-on lab challenges and problem-solving sessions led by senior science faculty.",
    icon: Sparkles,
    tone: "amber",
  },
  {
    title: "Basketball & Table Tennis",
    category: "Sports" as const,
    schedule: "Wed & Fri · 4:00 PM",
    location: "Indoor Court",
    desc: "Skill drills and friendly fixtures promoting fitness, teamwork, and focus.",
    icon: Trophy,
    tone: "emerald",
  },
]

const categories: Category[] = ["All", "STEM & Clubs", "Sports", "Arts & Leadership"]

export function ActivitiesPage({ user, backendStatus }: PageProps) {
  const [selected, setSelected] = useState<Category>("All")

  const visible =
    selected === "All"
      ? activitiesList
      : activitiesList.filter((item) => item.category === selected)

  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <Sparkles size={14} /> Campus Life &amp; Activities
          </span>
          <h1>Co-curricular clubs, athletics, and leadership beyond the classroom.</h1>
          <p>
            Students thrive when academic rigor is balanced with robotics, creative arts, debate,
            and competitive sports.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="activities-filter">
          <div className="chip-group">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`chip ${selected === cat ? "active" : ""}`}
                onClick={() => setSelected(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="records-count">
            Showing <strong>{visible.length}</strong> activities
          </span>
        </div>

        <div className="landing-cards">
          {visible.map((act) => {
            const Icon = act.icon
            return (
              <article key={act.title} className="landing-card">
                <div className="activity-top">
                  <div className={`landing-card-icon ${act.tone}`}>
                    <Icon size={20} />
                  </div>
                  <span className="code-tag">{act.category}</span>
                </div>
                <h3>{act.title}</h3>
                <p>{act.desc}</p>
                <div className="activity-meta">
                  <span><Calendar size={13} /> {act.schedule}</span>
                  <span>{act.location}</span>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </PublicShell>
  )
}
