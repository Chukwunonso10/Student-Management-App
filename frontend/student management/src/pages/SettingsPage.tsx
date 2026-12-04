import React, { useState } from "react"
import { updateAdminProfile, type AuthUser } from "../api/client"

interface SettingsPageProps {
  user: AuthUser
  onUserUpdated: (updated: AuthUser) => void
}

export function SettingsPage({ user, onUserUpdated }: SettingsPageProps) {
  const [firstName, setFirstName] = useState(user.firstName)
  const [lastName, setLastName] = useState(user.lastName)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setMessage("")
    setError("")

    const formData = new FormData()
    if (firstName.trim()) formData.append("firstName", firstName.trim())
    if (lastName.trim()) formData.append("lastName", lastName.trim())
    if (photoFile) formData.append("photo", photoFile)

    try {
      setSaving(true)
      const res = await updateAdminProfile(formData)
      onUserUpdated({ ...res.admin, role: "Admin" })
      setPhotoFile(null)
      setMessage("Profile updated successfully.")
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not update profile"
      setError(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <div className="section-header">
        <div>
          <h1>Admin Profile Settings</h1>
          <p>Update your display name and profile avatar stored in Cloudinary.</p>
        </div>
      </div>

      <section className="panel settings-card">
        {user.photo && <img src={user.photo} alt={user.firstName} className="avatar-lg" />}
        <form onSubmit={handleSubmit} className="modal-form">
          {message && <div className="alert info">{message}</div>}
          {error && <div className="alert error">{error}</div>}
          <div className="two-col">
            <label className="field">
              <span>First Name</span>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Last Name</span>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span>Profile Photo</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
            />
          </label>
          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
