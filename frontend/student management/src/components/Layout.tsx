import React, { useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import {
  Award,
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react"
import type { AuthUser } from "../api/client"

interface LayoutProps {
  user: AuthUser
  backendStatus: "checking" | "online" | "offline"
  onLogout: () => void
  children: React.ReactNode
}

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": { title: "Overview", subtitle: "Academic snapshot and recent performance" },
  "/students": { title: "Students", subtitle: "Directory, class assignments, and enrollment status" },
  "/academics": { title: "Classes & Subjects", subtitle: "Manage classes, subjects, and teaching staff" },
  "/results": { title: "Exam Results", subtitle: "Examination scores, grades, and transcripts" },
  "/settings": { title: "Profile Settings", subtitle: "Manage your administrator profile and avatar" },
}

export function Layout({ user, backendStatus, onLogout, children }: LayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()

  const currentMeta = pageMeta[location.pathname] || {
    title: "School Portal",
    subtitle: "Scholaris Academic Workspace",
  }

  const today = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date())

  const navItems = [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, roles: ["Admin", "Teacher", "Student", "Guardian"] },
    { to: "/students", label: "Students", icon: GraduationCap, roles: ["Admin", "Teacher"] },
    { to: "/academics", label: "Classes & Subjects", icon: BookOpen, roles: ["Admin", "Teacher", "Student"] },
    { to: "/results", label: user.role === "Student" ? "My Results" : "Exam Results", icon: Award, roles: ["Admin", "Teacher", "Student"] },
    { to: "/settings", label: "Profile Settings", icon: Settings, roles: ["Admin"] },
  ].filter((item) => item.roles.includes(user.role))

  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase()

  return (
    <div className="app-shell">
      {drawerOpen && <div className="sidebar-overlay" onClick={() => setDrawerOpen(false)} />}

      <aside className={`sidebar ${drawerOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <Link to="/" className="brand brand-link">
            <div className="brand-mark">
              <Users size={18} />
            </div>
            <div>
              <div className="brand-name">SCHOLARIS</div>
              <div className="brand-sub">{user.role} Portal</div>
            </div>
          </Link>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            {user.photo ? (
              <img src={user.photo} alt={user.firstName} className="avatar-sm" />
            ) : (
              <div className="avatar-fallback">{initials || "U"}</div>
            )}
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">
                {user.firstName} {user.lastName}
              </div>
              <div className="sidebar-user-role">{user.role}</div>
            </div>
          </div>
          <button type="button" className="logout-btn" onClick={onLogout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="topbar-title">{currentMeta.title}</div>
              <div className="topbar-sub">
                {today} · {currentMeta.subtitle}
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <span className={`api-pill ${backendStatus}`}>
              <span className="dot" />
              API {backendStatus}
            </span>
            <div className="role-chip">{user.role}</div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  )
}
