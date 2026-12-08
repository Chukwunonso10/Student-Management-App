export type {
  AuthUser,
  ClassItem,
  OverviewResponse,
  ResultItem,
  Role,
  StudentItem,
  SubjectItem,
  TeacherItem,
} from "./types"

const API_URL = (import.meta.env.VITE_API_URL || "https://student-management-backend-orpin.vercel.app").replace(/\/+$/, "")
const TOKEN_KEY = "school_portal_token"

// --- Token Helpers ---

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// --- Core Fetch Function ---

async function sendRequest(path: string, method = "GET", body?: unknown) {
  const token = getStoredToken()
  const isFileUpload = body instanceof FormData

  const headers: Record<string, string> = {}
  if (!isFileUpload) {
    headers["Content-Type"] = "application/json"
  }
  if (token) {
    headers["Authorization"] = `Bearer ${token}`
  }

  let requestBody: BodyInit | undefined
  if (body) {
    requestBody = isFileUpload ? body : JSON.stringify(body)
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: requestBody,
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || "Request failed")
  }

  return data
}

// --- API Functions ---

export function getHealth() {
  return sendRequest("/api/health")
}

export function login(email: string, password: string) {
  return sendRequest("/api/auth/login", "POST", { email, password })
}

export function getMe() {
  return sendRequest("/api/auth/me")
}

export function updateAdminProfile(formData: FormData) {
  return sendRequest("/api/admin/updateProfile", "PUT", formData)
}

export function getOverview() {
  return sendRequest("/api/dashboard/overview")
}

export function getStudents(filters?: { search?: string; classId?: string; status?: string }) {
  const params = new URLSearchParams()
  if (filters?.search) params.set("search", filters.search)
  if (filters?.classId) params.set("classId", filters.classId)
  if (filters?.status) params.set("status", filters.status)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/students${query}`)
}

export function createStudent(studentData: {
  firstName: string
  lastName: string
  email: string
  password: string
  gender?: string
  emergencyContacts?: string
  classId?: string
}) {
  return sendRequest("/api/students", "POST", studentData)
}

export function assignStudentClass(studentId: string, classId: string) {
  return sendRequest(`/api/students/${studentId}/assign-class`, "PUT", { classId })
}

export function getTeachers(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : ""
  return sendRequest(`/api/teachers${query}`)
}

export function createTeacher(teacherData: {
  firstName: string
  lastName: string
  email: string
  password: string
}) {
  return sendRequest("/api/teachers", "POST", teacherData)
}

export function getClasses() {
  return sendRequest("/api/classes")
}

export function createClass(classData: {
  className: string
  classCode: string
  academicYear: string
  grade?: string
  teacherId?: string
}) {
  return sendRequest("/api/classes", "POST", classData)
}

export function getSubjects(classId = "") {
  const query = classId ? `?classId=${encodeURIComponent(classId)}` : ""
  return sendRequest(`/api/subjects${query}`)
}

export function createSubject(subjectData: {
  name: string
  code: string
  classId: string
  teacherId?: string
}) {
  return sendRequest("/api/subjects", "POST", subjectData)
}

export function getResults(filters?: { classId?: string; subjectId?: string; search?: string }) {
  const params = new URLSearchParams()
  if (filters?.classId) params.set("classId", filters.classId)
  if (filters?.subjectId) params.set("subjectId", filters.subjectId)
  if (filters?.search) params.set("search", filters.search)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/results${query}`)
}

export function createResult(resultData: {
  studentId: string
  classId: string
  subjectId: string
  examTitle: string
  term: string
  score: number
  totalMarks: number
  remarks?: string
}) {
  return sendRequest("/api/results", "POST", resultData)
}

export const api = {
  getHealth,
  login,
  getMe,
  updateAdminProfile,
  getOverview,
  getStudents,
  createStudent,
  assignStudentClass,
  getTeachers,
  createTeacher,
  getClasses,
  createClass,
  getSubjects,
  createSubject,
  getResults,
  createResult,
}
