import React, { useEffect, useState } from "react"
import { CalendarDays, MapPin, Megaphone, Plus, Search, Trash2 } from "lucide-react"
import {
  createAnnouncement,
  createEvent,
  deleteAnnouncement,
  getAnnouncements,
  getClasses,
  getEvents,
  type AnnouncementItem,
  type AuthUser,
  type ClassItem,
  type EventItem,
} from "../api/client"
import { Modal } from "../components/Modal"

type Tab = "announcements" | "events"

const emptyAnnouncementForm = {
  title: "",
  description: "",
  category: "general",
  targetAudience: "all",
  expiresAt: "",
}

const emptyEventForm = {
  title: "",
  description: "",
  startDate: "",
  endDate: "",
  startTime: "09:00",
  endTime: "12:00",
  location: "",
  classIds: [] as string[],
}

export function CampusPage({ user }: { user: AuthUser }) {
  const [tab, setTab] = useState<Tab>("announcements")
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [classes, setClasses] = useState<ClassItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [noticeModal, setNoticeModal] = useState(false)
  const [eventModal, setEventModal] = useState(false)
  const [noticeForm, setNoticeForm] = useState(emptyAnnouncementForm)
  const [eventForm, setEventForm] = useState(emptyEventForm)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)

  const canManage = user.role === "Admin" || user.role === "Teacher"
  const isAdmin = user.role === "Admin"

  useEffect(() => {
    async function loadCampusData() {
      try {
        const [noticesRes, eventsRes, classesRes] = await Promise.all([
          getAnnouncements({ search: search.trim() }),
          getEvents(search.trim()),
          getClasses(),
        ])
        setAnnouncements(noticesRes.announcements)
        setEvents(eventsRes.events)
        setClasses(classesRes.classes)
        setError("")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load campus updates")
      } finally {
        setLoading(false)
      }
    }

    loadCampusData()
  }, [search, refreshCount])

  function reloadData() {
    setRefreshCount((count) => count + 1)
  }

  async function handleCreateNotice(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createAnnouncement(noticeForm)
      setNoticeModal(false)
      setNoticeForm(emptyAnnouncementForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not publish announcement")
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteNotice(id: string) {
    try {
      await deleteAnnouncement(id)
      reloadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete announcement")
    }
  }

  async function handleCreateEvent(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    try {
      setSaving(true)
      await createEvent(eventForm)
      setEventModal(false)
      setEventForm(emptyEventForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create event")
    } finally {
      setSaving(false)
    }
  }

  function toggleEventClass(classId: string) {
    if (eventForm.classIds.includes(classId)) {
      setEventForm({ ...eventForm, classIds: eventForm.classIds.filter((id) => id !== classId) })
    } else {
      setEventForm({ ...eventForm, classIds: [...eventForm.classIds, classId] })
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>Announcements &amp; Campus Events</h1>
          <p>Stay updated on school notices, academic circulars, and upcoming activities.</p>
        </div>

        {canManage && (
          <div className="hero-actions">
            {tab === "announcements" ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setNoticeModal(true)
                }}
              >
                <Plus size={16} /> Post Announcement
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setModalError("")
                  setEventModal(true)
                }}
              >
                <Plus size={16} /> Schedule Event
              </button>
            )}
          </div>
        )}
      </div>

      <div className="toolbar">
        <div className="chip-group">
          <button
            type="button"
            className={`chip ${tab === "announcements" ? "active" : ""}`}
            onClick={() => setTab("announcements")}
          >
            <Megaphone size={14} /> Announcements ({announcements.length})
          </button>
          <button
            type="button"
            className={`chip ${tab === "events" ? "active" : ""}`}
            onClick={() => setTab("events")}
          >
            <CalendarDays size={14} /> Events ({events.length})
          </button>
        </div>

        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notices and events..."
          />
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <div className="panel">Loading updates...</div>
      ) : tab === "announcements" ? (
        announcements.length === 0 ? (
          <div className="panel empty-state">
            <Megaphone size={28} />
            <strong>No announcements published yet</strong>
            <span>School notices posted by administrators or teachers will appear here.</span>
          </div>
        ) : (
          <div className="card-grid">
            {announcements.map((a) => (
              <article key={a.id} className="record-card">
                <div className="record-card-top">
                  <div>
                    <span className="code-tag">{a.category}</span>
                    <h3>{a.title}</h3>
                  </div>
                  <span className="status-pill active">{a.targetAudience}</span>
                </div>

                <p className="card-copy">{a.description}</p>

                <div className="record-meta">
                  <div>
                    <span>Posted</span>
                    <strong>{new Date(a.createdAt).toLocaleDateString()}</strong>
                  </div>
                  {a.expiresAt && (
                    <div>
                      <span>Expires</span>
                      <strong>{new Date(a.expiresAt).toLocaleDateString()}</strong>
                    </div>
                  )}
                </div>

                {isAdmin && (
                  <div className="record-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary sm"
                      onClick={() => handleDeleteNotice(a.id)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )
      ) : events.length === 0 ? (
        <div className="panel empty-state">
          <CalendarDays size={28} />
          <strong>No events scheduled yet</strong>
          <span>Campus events and assemblies will appear here.</span>
        </div>
      ) : (
        <div className="card-grid">
          {events.map((ev) => (
            <article key={ev.id} className="record-card">
              <div className="record-card-top">
                <div>
                  <span className="code-tag mono">
                    {new Date(ev.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                  <h3>{ev.title}</h3>
                </div>
                <span className="status-pill active">
                  {ev.startTime} – {ev.endTime}
                </span>
              </div>

              {ev.description && <p className="card-copy">{ev.description}</p>}

              <div className="record-meta">
                <div>
                  <span>Venue</span>
                  <strong className="inline-icon-text">
                    <MapPin size={13} /> {ev.location || "Main Campus"}
                  </strong>
                </div>
                <div>
                  <span>Dates</span>
                  <strong>
                    {new Date(ev.startDate).toLocaleDateString()} – {new Date(ev.endDate).toLocaleDateString()}
                  </strong>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={noticeModal}
        title="Post Announcement"
        subtitle="Share important school notices with selected audiences."
        onClose={() => setNoticeModal(false)}
      >
        <form onSubmit={handleCreateNotice} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <label className="field">
            <span>Title *</span>
            <input
              type="text"
              required
              maxLength={50}
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
            />
          </label>
          <div className="two-col">
            <label className="field">
              <span>Category</span>
              <select
                value={noticeForm.category}
                onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
              >
                <option value="general">General</option>
                <option value="academic">Academic</option>
                <option value="disciplinary">Disciplinary</option>
              </select>
            </label>
            <label className="field">
              <span>Audience</span>
              <select
                value={noticeForm.targetAudience}
                onChange={(e) => setNoticeForm({ ...noticeForm, targetAudience: e.target.value })}
              >
                <option value="all">Everyone</option>
                <option value="students">Students</option>
                <option value="teachers">Teachers</option>
                <option value="parents">Parents / Guardians</option>
              </select>
            </label>
          </div>
          <label className="field">
            <span>Message *</span>
            <textarea
              required
              minLength={3}
              rows={3}
              value={noticeForm.description}
              onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Expires On (optional)</span>
            <input
              type="date"
              value={noticeForm.expiresAt}
              onChange={(e) => setNoticeForm({ ...noticeForm, expiresAt: e.target.value })}
            />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setNoticeModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Posting..." : "Publish"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={eventModal}
        title="Schedule Event"
        subtitle="Add a campus event to the school calendar."
        onClose={() => setEventModal(false)}
      >
        <form onSubmit={handleCreateEvent} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}
          <label className="field">
            <span>Event Title *</span>
            <input
              type="text"
              required
              maxLength={50}
              value={eventForm.title}
              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
            />
          </label>
          <div className="two-col">
            <label className="field">
              <span>Start Date *</span>
              <input
                type="date"
                required
                value={eventForm.startDate}
                onChange={(e) => setEventForm({ ...eventForm, startDate: e.target.value })}
              />
            </label>
            <label className="field">
              <span>End Date *</span>
              <input
                type="date"
                required
                value={eventForm.endDate}
                onChange={(e) => setEventForm({ ...eventForm, endDate: e.target.value })}
              />
            </label>
          </div>
          <div className="three-col">
            <label className="field">
              <span>Start Time *</span>
              <input
                type="time"
                required
                value={eventForm.startTime}
                onChange={(e) => setEventForm({ ...eventForm, startTime: e.target.value })}
              />
            </label>
            <label className="field">
              <span>End Time *</span>
              <input
                type="time"
                required
                value={eventForm.endTime}
                onChange={(e) => setEventForm({ ...eventForm, endTime: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Location</span>
              <input
                type="text"
                placeholder="Main Hall"
                value={eventForm.location}
                onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
              />
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <textarea
              rows={2}
              maxLength={200}
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
            />
          </label>
          {classes.length > 0 && (
            <div className="field">
              <span>Participating Classes (optional)</span>
              <div className="checkbox-list">
                {classes.map((c) => (
                  <label key={c.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={eventForm.classIds.includes(c.id)}
                      onChange={() => toggleEventClass(c.id)}
                    />
                    <span>{c.className} ({c.classCode})</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setEventModal(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Event"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
