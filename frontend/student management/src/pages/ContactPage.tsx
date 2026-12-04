import React, { useState } from "react"
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react"
import type { AuthUser } from "../api/client"
import { PublicShell } from "../components/PublicShell"

interface PageProps {
  user: AuthUser | null
  backendStatus: "checking" | "online" | "offline"
}

export function ContactPage({ user, backendStatus }: PageProps) {
  const [form, setForm] = useState({ name: "", email: "", subject: "Admissions Inquiry", message: "" })
  const [error, setError] = useState("")
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setSubmitted(false)
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Please fill in your name, email address, and message.")
      return
    }
    setSubmitted(true)
    setForm({ name: "", email: "", subject: "Admissions Inquiry", message: "" })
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
            Reach our school administration office directly or send a message using the form below.
          </p>
        </div>
      </section>

      <section className="landing-section">
        <div className="contact-grid">
          <div className="contact-info-stack">
            <div className="landing-card">
              <div className="landing-card-icon blue">
                <MapPin size={20} />
              </div>
              <h3>Main Campus</h3>
              <p>14 Scholaris Avenue, Academic District</p>
            </div>
            <div className="landing-card">
              <div className="landing-card-icon amber">
                <Phone size={20} />
              </div>
              <h3>Phone &amp; Admissions</h3>
              <p>+233 (0) 30 555 0194 · Mon–Fri</p>
            </div>
            <div className="landing-card">
              <div className="landing-card-icon emerald">
                <Clock size={20} />
              </div>
              <h3>Office Hours</h3>
              <p>Monday – Friday, 8:00 AM – 4:30 PM</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="panel modal-form contact-form" noValidate>
            <div>
              <h2>Send us a message</h2>
              <p className="muted-sub">Our team typically responds within one school day.</p>
            </div>

            {error && <div className="alert error">{error}</div>}
            {submitted && (
              <div className="alert info">
                Thank you! Your inquiry has been received by the Scholaris administration desk.
              </div>
            )}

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
              <button type="submit" className="btn btn-primary">
                <Send size={15} /> Send Message
              </button>
            </div>
          </form>
        </div>
      </section>
    </PublicShell>
  )
}
