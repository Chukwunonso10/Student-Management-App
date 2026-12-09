import React, { useState } from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import {
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  UserCheck,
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
  "/guardians": { title: "Guardians", subtitle: "Parents, identification records, and linked wards" },
  "/academics": { title: "Academics", subtitle: "Manage classes, subjects, courses, and teaching staff" },
  "/assignments": { title: "Assignments", subtitle: "Coursework tasks, submission rules, and due dates" },
  "/attendance": { title: "Attendance", subtitle: "Daily roll call and attendance tracking" },
  "/results": { title: "Exams & Results", subtitle: "Examination timetables, scores, and transcripts" },
  "/campus": { title: "Campus Noticeboard", subtitle: "School announcements and upcoming events" },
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
    { to: "/students", label: user.role === "Guardian" ? "My Wards" : "Students", icon: GraduationCap, roles: ["Admin", "Teacher", "Guardian"] },
    { to: "/guardians", label: "Guardians", icon: UserCheck, roles: ["Admin", "Teacher"] },
    { to: "/academics", label: user.role === "Student" ? "My Class" : "Classes & Courses", icon: BookOpen, roles: ["Admin", "Teacher", "Student"] },
    { to: "/assignments", label: "Assignments", icon: ClipboardList, roles: ["Admin", "Teacher", "Student"] },
    { to: "/attendance", label: "Attendance", icon: CalendarCheck, roles: ["Admin", "Teacher", "Student", "Guardian"] },
    { to: "/results", label: user.role === "Student" ? "Exams & Results" : "Exams & Results", icon: Award, roles: ["Admin", "Teacher", "Student", "Guardian"] },
    { to: "/campus", label: "Notices & Events", icon: Megaphone, roles: ["Admin", "Teacher", "Student", "Guardian"] },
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
