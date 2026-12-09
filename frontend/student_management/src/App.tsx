import { useEffect, useState } from "react"
import { Navigate, Route, Routes } from "react-router-dom"
import { clearStoredToken, getHealth, getMe, getStoredToken, type AuthUser } from "./api/client"
import { Layout } from "./components/Layout"
import { LandingPage } from "./pages/LandingPage"
import { AboutPage } from "./pages/AboutPage"
import { ProgramsPage } from "./pages/ProgramsPage"
import { ActivitiesPage } from "./pages/ActivitiesPage"
import { ContactPage } from "./pages/ContactPage"
import { LoginPage } from "./pages/LoginPage"
import { OverviewPage } from "./pages/OverviewPage"
import { StudentsPage } from "./pages/StudentsPage"
import { GuardiansPage } from "./pages/GuardiansPage"
import { AcademicsPage } from "./pages/AcademicsPage"
import { AssignmentsPage } from "./pages/AssignmentsPage"
import { AttendancePage } from "./pages/AttendancePage"
import { ResultsPage } from "./pages/ResultsPage"
import { CampusPage } from "./pages/CampusPage"
import { SettingsPage } from "./pages/SettingsPage"

export default function App() {
  const [backendStatus, setBackendStatus] = useState<"checking" | "online" | "offline">("checking")
  const [user, setUser] = useState<AuthUser | null>(null)
  const [checkingAuth, setCheckingAuth] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    async function checkBackendAndUser() {
      try {
        await getHealth()
        setBackendStatus("online")
      } catch {
        setBackendStatus("offline")
      }

      const token = getStoredToken()
      if (!token) return

      try {
        const res = await getMe()
        setUser(res.user)
      } catch {
        clearStoredToken()
      } finally {
        setCheckingAuth(false)
      }
    }

    checkBackendAndUser()
  }, [])

  function handleLogout() {
    clearStoredToken()
    setUser(null)
  }

  if (checkingAuth) {
    return (
      <div className="splash-screen">
        <p>Loading Scholaris Portal...</p>
      </div>
    )
  }

  function renderPortalPage(page: React.ReactNode, allowedRoles?: string[]) {
    if (!user) {
      return <Navigate to="/login" replace />
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/dashboard" replace />
    }
    return (
      <Layout user={user} backendStatus={backendStatus} onLogout={handleLogout}>
        {page}
      </Layout>
    )
  }

  return (
    <Routes>
      {/* Public Website Pages */}
      <Route path="/" element={<LandingPage user={user} backendStatus={backendStatus} />} />
      <Route path="/about" element={<AboutPage user={user} backendStatus={backendStatus} />} />
      <Route path="/programs" element={<ProgramsPage user={user} backendStatus={backendStatus} />} />
      <Route path="/activities" element={<ActivitiesPage user={user} backendStatus={backendStatus} />} />
      <Route path="/contact" element={<ContactPage user={user} backendStatus={backendStatus} />} />

      {/* Login */}
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <LoginPage backendStatus={backendStatus} onSuccess={setUser} />
          )
        }
      />

      {/* Protected Portal Pages */}
      <Route path="/dashboard" element={renderPortalPage(<OverviewPage user={user!} />)} />
      <Route
        path="/students"
        element={renderPortalPage(<StudentsPage user={user!} />, ["Admin", "Teacher", "Guardian"])}
      />
      <Route
        path="/guardians"
        element={renderPortalPage(<GuardiansPage user={user!} />, ["Admin", "Teacher"])}
      />
      <Route
        path="/academics"
        element={renderPortalPage(<AcademicsPage user={user!} />, ["Admin", "Teacher", "Student"])}
      />
      <Route
        path="/assignments"
        element={renderPortalPage(<AssignmentsPage user={user!} />, ["Admin", "Teacher", "Student"])}
      />
      <Route path="/attendance" element={renderPortalPage(<AttendancePage user={user!} />)} />
      <Route path="/results" element={renderPortalPage(<ResultsPage user={user!} />)} />
      <Route path="/campus" element={renderPortalPage(<CampusPage user={user!} />)} />
      <Route
        path="/settings"
        element={renderPortalPage(<SettingsPage user={user!} onUserUpdated={setUser} />, ["Admin"])}
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/"} replace />} />
    </Routes>
  )
}
