import React, { useEffect, useState } from "react"
import { Link2, Plus, Search, UserCheck } from "lucide-react"
import {
  createGuardian,
  getGuardians,
  getStudents,
  linkGuardianStudents,
  type AuthUser,
  type GuardianItem,
  type StudentItem,
} from "../api/client"
import { Modal } from "../components/Modal"

const emptyGuardianForm = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  gender: "Others",
  phoneNumber: "",
  idType: "NIN",
  studentIds: [] as string[],
}

export function GuardiansPage({ user }: { user: AuthUser }) {
  const [guardians, setGuardians] = useState<GuardianItem[]>([])
  const [students, setStudents] = useState<StudentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [refreshCount, setRefreshCount] = useState(0)

  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState(emptyGuardianForm)
  const [modalError, setModalError] = useState("")
  const [saving, setSaving] = useState(false)

  const [linkTarget, setLinkTarget] = useState<GuardianItem | null>(null)
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])

  const isAdmin = user.role === "Admin"

  useEffect(() => {
    async function loadGuardiansPage() {
      try {
        const [guardiansRes, studentsRes] = await Promise.all([
          getGuardians(search.trim()),
          getStudents(),
        ])
        setGuardians(guardiansRes.guardians)
        setStudents(studentsRes.students)
        setError("")
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load guardians")
      } finally {
        setLoading(false)
      }
    }

    loadGuardiansPage()
  }, [search, refreshCount])

  function reloadData() {
    setRefreshCount((count) => count + 1)
  }

  function toggleFormStudent(studentId: string) {
    if (form.studentIds.includes(studentId)) {
      setForm({ ...form, studentIds: form.studentIds.filter((id) => id !== studentId) })
    } else {
      setForm({ ...form, studentIds: [...form.studentIds, studentId] })
    }
  }

  function openLinkModal(guardian: GuardianItem) {
    setModalError("")
    setLinkTarget(guardian)
    setSelectedStudentIds(guardian.students.map((s) => s.id))
  }

  function toggleLinkStudent(studentId: string) {
    if (selectedStudentIds.includes(studentId)) {
      setSelectedStudentIds(selectedStudentIds.filter((id) => id !== studentId))
    } else {
      setSelectedStudentIds([...selectedStudentIds, studentId])
    }
  }

  async function handleCreateGuardian(event: React.FormEvent) {
    event.preventDefault()
    setModalError("")
    if (form.email.trim().toLowerCase() === user.email.toLowerCase()) {
      setModalError("This email belongs to your administrator account and cannot be used.")
      return
    }
    try {
      setSaving(true)
      await createGuardian(form)
      setAddOpen(false)
      setForm(emptyGuardianForm)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not create guardian")
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveLinks(event: React.FormEvent) {
    event.preventDefault()
    if (!linkTarget) return
    setModalError("")
    try {
      setSaving(true)
      await linkGuardianStudents(linkTarget.id, selectedStudentIds)
      setLinkTarget(null)
      reloadData()
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Could not link students")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>Guardians Directory</h1>
          <p>Manage parent accounts, identification types, and linked student wards.</p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setModalError("")
              setAddOpen(true)
            }}
          >
            <Plus size={16} /> Add Guardian
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guardians by name, email, or ward..."
          />
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {loading ? (
        <div className="panel">Loading guardians...</div>
      ) : guardians.length === 0 ? (
        <div className="panel empty-state">
          <UserCheck size={28} />
          <strong>No guardians registered yet</strong>
          <span>Create a guardian account and link them to enrolled students.</span>
        </div>
      ) : (
        <div className="card-grid">
          {guardians.map((g) => {
            const initials = `${g.firstName[0] || ""}${g.lastName[0] || ""}`.toUpperCase()
            return (
              <article key={g.id} className="record-card">
                <div className="record-card-top">
                  <div className="identity">
                    <div className="avatar-badge indigo">{initials || "G"}</div>
                    <div>
                      <h3>{g.firstName} {g.lastName}</h3>
                      <p>{g.email}</p>
                    </div>
                  </div>
                  <span className="code-tag">{g.idType}</span>
                </div>

                <div className="record-meta">
                  <div>
                    <span>Phone</span>
                    <strong>{g.phoneNumber || "Not set"}</strong>
                  </div>
                  <div>
                    <span>Linked Wards</span>
                    <strong className="mono">{g.students.length}</strong>
                  </div>
                </div>

                <div className="ward-chip-row">
                  {g.students.length === 0 ? (
                    <span className="muted-inline">No linked students</span>
                  ) : (
                    g.students.map((st) => (
                      <span key={st.id} className="status-pill active">
                        {st.firstName} {st.lastName}
                      </span>
                    ))
                  )}
                </div>

                {isAdmin && (
                  <div className="record-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary sm"
                      onClick={() => openLinkModal(g)}
                    >
                      <Link2 size={14} /> Link Students
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      <Modal
        open={addOpen}
        title="Register Guardian"
        subtitle="Create a parent/guardian portal login and link students."
        onClose={() => setAddOpen(false)}
      >
        <form onSubmit={handleCreateGuardian} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}

          <div className="two-col">
            <label className="field">
              <span>First Name *</span>
              <input
                type="text"
                required
                maxLength={20}
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Last Name *</span>
              <input
                type="text"
                required
                maxLength={20}
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              />
            </label>
          </div>

          <div className="two-col">
            <label className="field">
              <span>Email *</span>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Phone Number</span>
              <input
                type="text"
                placeholder="+234..."
                value={form.phoneNumber}
                onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              />
            </label>
          </div>

          <div className="three-col">
            <label className="field">
              <span>Password (min 8) *</span>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </label>
            <label className="field">
              <span>ID Type</span>
              <select
                value={form.idType}
                onChange={(e) => setForm({ ...form, idType: e.target.value })}
              >
                <option value="NIN">NIN</option>
                <option value="Drivers License">Drivers License</option>
                <option value="PassPort">PassPort</option>
                <option value="Others">Others</option>
              </select>
            </label>
            <label className="field">
              <span>Gender</span>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Others">Others</option>
              </select>
            </label>
          </div>

          <div className="field">
            <span>Link Students (optional)</span>
            <div className="checkbox-list">
              {students.length === 0 ? (
                <span className="muted-inline">No students available yet.</span>
              ) : (
                students.map((st) => (
                  <label key={st.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={form.studentIds.includes(st.id)}
                      onChange={() => toggleFormStudent(st.id)}
                    />
                    <span>
                      {st.firstName} {st.lastName} ({st.class?.className || "No Class"})
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Creating..." : "Create Guardian"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(linkTarget)}
        title="Link Students to Guardian"
        subtitle={linkTarget ? `Select students cared for by ${linkTarget.firstName} ${linkTarget.lastName}` : ""}
        onClose={() => setLinkTarget(null)}
      >
        <form onSubmit={handleSaveLinks} className="modal-form">
          {modalError && <div className="alert error">{modalError}</div>}

          <div className="checkbox-list">
            {students.map((st) => (
              <label key={st.id} className="checkbox-row">
                <input
                  type="checkbox"
                  checked={selectedStudentIds.includes(st.id)}
                  onChange={() => toggleLinkStudent(st.id)}
                />
                <span>
                  {st.firstName} {st.lastName} ({st.class?.className || "Unassigned"})
                </span>
              </label>
            ))}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setLinkTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Links"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
