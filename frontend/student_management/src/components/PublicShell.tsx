import React, { useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { ArrowRight, GraduationCap, Menu, X } from "lucide-react"
import type { AuthUser } from "../api/client"

interface PublicShellProps {
  user: AuthUser | null
  darkHeader?: boolean
  children: React.ReactNode
}

const publicLinks = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/programs", label: "Programs" },
  { to: "/activities", label: "Activities" },
  { to: "/contact", label: "Contact" },
]

export function PublicShell({
  user,
  darkHeader = false,
  children,
}: PublicShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="landing-page">
      <div className={`public-nav-strip ${darkHeader ? "dark" : "light"}`}>
        <header className="landing-nav">
          <Link to="/" className="landing-brand">
            <span className="brand-mark">
              <GraduationCap size={18} />
            </span>
            <span>SCHOLARIS</span>
          </Link>

          <nav className="landing-links" aria-label="Primary navigation">
            {publicLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `pub-link ${isActive ? "active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="landing-nav-actions">
            <Link to={user ? "/dashboard" : "/login"} className="btn btn-primary sm">
              {user ? "Dashboard" : "Portal Login"} <ArrowRight size={14} />
            </Link>
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle public menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {menuOpen && (
          <nav className="public-mobile-menu" aria-label="Mobile navigation">
            {publicLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) => `pub-mobile-link ${isActive ? "active" : ""}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}
      </div>

      <main>{children}</main>

      <footer className="public-footer">
        <div className="public-footer-inner">
          <div>
            <div className="landing-brand light">
              <span className="brand-mark">
                <GraduationCap size={18} />
              </span>
              <span>SCHOLARIS</span>
            </div>
            <p className="footer-copy">
              Student records, academic classes, attendance, and exam results portal.
            </p>
          </div>

          <div className="footer-links">
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
            <Link to="/programs">Programs</Link>
            <Link to="/activities">Activities</Link>
            <Link to="/contact">Contact</Link>
            <Link to={user ? "/dashboard" : "/login"}>
              {user ? "Dashboard" : "Portal Login"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
