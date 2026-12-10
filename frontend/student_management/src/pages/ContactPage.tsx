import React, { useEffect, useState } from "react"
import { Mail, MapPin, Send } from "lucide-react"
import { getPublicOverview, submitContactInquiry, type AuthUser } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

export function ContactPage({ user, backendStatus }: PageProps) {
  const [addresses, setAddresses] = useState<{ id: string; street: string; location: string }[]>([])
  const [form, setForm] = useState({ name: "", email: "", subject: "Admissions Inquiry", message: "" })
  const [error, setError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function loadAddresses() {
      try {
        const res = await getPublicOverview()
        setAddresses(res.addresses || [])
      } catch {
        setAddresses([])
      }
    }

    loadAddresses()
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSuccessMsg("")
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in your name, email address, and message.")
      return
    }

    try {
      setSubmitting(true)
      const res = await submitContactInquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject,
        message: form.message.trim(),
      })
      setSuccessMsg(res.message || "Your inquiry has been saved.")
      setForm({ name: "", email: "", subject: "Admissions Inquiry", message: "" })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit message")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicShell user={user} backendStatus={backendStatus} darkHeader>
      <section className="page-banner-hero">
        <div className="page-banner-inner">
          <span className="hero-eyebrow">
            <Mail size={14} /> Contact Scholaris
          </span>
          <h1>Questions about admissions, academics, or portal access?</h1>
          <p>
            Send us an inquiry below and it will be recorded directly in our database.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="contact-grid">
          <div className="contact-info-stack">
            {addresses.length === 0 ? (
              <div className="landing-card">
                <div className="landing-card-icon blue">
                  <MapPin size={20} />
                </div>
                <h3>Campus Locations</h3>
                <p>No campus addresses have been added to the database yet.</p>
              </div>
            ) : (
              addresses.map((addr) => (
                <div key={addr.id} className="landing-card">
                  <div className="landing-card-icon blue">
                    <MapPin size={20} />
                  </div>
                  <h3>{addr.location}</h3>
                  <p>{addr.street}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSubmit} className="panel modal-form contact-form" noValidate>
            <div>
              <h2>Send us a message</h2>
              <p className="muted-sub">Messages are saved directly in our inquiry database.</p>
            </div>

            {error && <div className="alert error">{error}</div>}
            {successMsg && <div className="alert info">{successMsg}</div>}

            <div className="two-col">
              <label className="field">
                <span>Full Name *</span>
                <input
                  type="text"
                  placeholder="Jane Doe"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="field">
                <span>Email Address *</span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
            </div>

            <label className="field">
              <span>Topic</span>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              >
                <option value="Admissions Inquiry">Admissions Inquiry</option>
                <option value="Student Portal Support">Student Portal Support</option>
                <option value="Academic Records">Academic Records</option>
                <option value="General Feedback">General Feedback</option>
              </select>
            </label>

            <label className="field">
              <span>Message *</span>
              <textarea
                rows={4}
                placeholder="How can we help you?"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </label>

            <div>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={15} /> {submitting ? "Sending..." : "Send Message"}
              </button>
            </div>
          </form>
        </div>
      </section>
    </PublicShell>
  )
}
