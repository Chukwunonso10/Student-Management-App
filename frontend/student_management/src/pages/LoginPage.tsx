import React, { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft, BookOpenCheck, GraduationCap, ShieldCheck } from "lucide-react"
import { login, setStoredToken, type AuthUser } from "../api/client"

interface LoginPageProps {
  onSuccess: (user: AuthUser) => void
}

export function LoginPage({ onSuccess }: LoginPageProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [serverError, setServerError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function validateForm() {
    const newErrors: { email?: string; password?: string } = {}
    if (!email.trim()) {
      newErrors.email = "Email is required"
    }
    if (!password) {
      newErrors.password = "Password is required"
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters"
    }
    return newErrors
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setServerError("")

    const validationErrors = validateForm()
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    try {
      setSubmitting(true)
      const res = await login(email.trim(), password)
      setStoredToken(res.token)
      onSuccess(res.user)
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to sign in"
      setServerError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-layout">
      <section className="auth-showcase">
        <div className="auth-brand">
          <div className="brand-mark lg">
            <GraduationCap size={22} />
          </div>
          <span>SCHOLARIS</span>
        </div>

        <h1>School records, classes, and results in one workspace.</h1>
        <p className="auth-lead">
          Manage enrollments, attendance, coursework, and examination grades with tailored access
          for administrators, teachers, students, and guardians.
        </p>

        <div className="auth-features">
          <div className="auth-feature">
            <ShieldCheck size={18} />
            <div>
              <strong>Role-Based Portals</strong>
              <span>Separate views for Admin, Teacher, Student, and Guardian accounts</span>
            </div>
          </div>
          <div className="auth-feature">
            <BookOpenCheck size={18} />
            <div>
              <strong>Attendance &amp; Grading</strong>
              <span>Daily roll call, assignments, and exam results in one place</span>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <form onSubmit={handleSubmit} className="auth-card" noValidate>
          <Link to="/" className="text-link inline-back">
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <div className="auth-card-head">
            <div>
              <h2>Sign in to Scholaris</h2>
              <p>Use your Admin, Teacher, Student, or Guardian credentials.</p>
            </div>
          </div>

          {serverError && <div className="alert error">{serverError}</div>}

          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@school.edu"
              autoComplete="email"
            />
            {errors.email && <small className="field-error">{errors.email}</small>}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
            {errors.password && <small className="field-error">{errors.password}</small>}
          </label>

          <button type="submit" className="btn btn-primary full" disabled={submitting}>
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </section>
    </div>
  )
}
