import { useEffect, useState } from "react"
import { Calendar, MapPin, Megaphone, Sparkles } from "lucide-react"
import { getPublicOverview, type AnnouncementItem, type AuthUser, type EventItem } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

type Category = "All" | "Events" | "Announcements"

export function ActivitiesPage({ user, backendStatus }: PageProps) {
  const [selected, setSelected] = useState<Category>("All")
  const [events, setEvents] = useState<EventItem[]>([])
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadActivities() {
      try {
        const res = await getPublicOverview()
        setEvents(res.events || [])
        setAnnouncements(res.announcements || [])
      } catch {
        setEvents([])
        setAnnouncements([])
      } finally {
        setLoading(false)
      }
    }

    loadActivities()
  }, [])

  const showEvents = selected === "All" || selected === "Events"
  const showNotices = selected === "All" || selected === "Announcements"
  const visibleCount = (showEvents ? events.length : 0) + (showNotices ? announcements.length : 0)

  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <Sparkles size={14} /> Campus Life &amp; Activities
          </span>
          <h1>Live school events and public announcements from our database.</h1>
          <p>
            Every event and public notice posted by administrators or teachers in the portal appears
            here automatically.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="activities-filter">
          <div className="chip-group">
            {(["All", "Events", "Announcements"] as Category[]).map((cat) => (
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
            Showing <strong>{visibleCount}</strong> {visibleCount === 1 ? "item" : "items"}
          </span>
        </div>

        {loading ? (
          <div className="panel">Loading events and notices from database...</div>
        ) : visibleCount === 0 ? (
          <div className="panel empty-state">
            <Calendar size={28} />
            <strong>No events or announcements published yet</strong>
            <span>Events and notices created inside the portal will show here live.</span>
          </div>
        ) : (
          <div className="landing-cards">
            {showEvents &&
              events.map((ev) => (
                <article key={ev.id} className="landing-card">
                  <div className="activity-top">
                    <div className="landing-card-icon blue">
                      <Calendar size={20} />
                    </div>
                    <span className="code-tag">Event</span>
                  </div>
                  <h3>{ev.title}</h3>
                  <p>{ev.description || "Scheduled campus event."}</p>
                  <div className="activity-meta">
                    <span>
                      <Calendar size={13} /> {new Date(ev.startDate).toLocaleDateString()} · {ev.startTime}
                    </span>
                    <span className="inline-icon-text">
                      <MapPin size={13} /> {ev.location || "Campus"}
                    </span>
                  </div>
                </article>
              ))}

            {showNotices &&
              announcements.map((ann) => (
                <article key={ann.id} className="landing-card">
                  <div className="activity-top">
                    <div className="landing-card-icon amber">
                      <Megaphone size={20} />
                    </div>
                    <span className="code-tag">{ann.category}</span>
                  </div>
                  <h3>{ann.title}</h3>
                  <p>{ann.description}</p>
                  <div className="activity-meta">
                    <span>Posted {new Date(ann.createdAt).toLocaleDateString()}</span>
                    <span>Audience: {ann.targetAudience}</span>
                  </div>
                </article>
              ))}
          </div>
        )}
      </section>
    </PublicShell>
  )
}
