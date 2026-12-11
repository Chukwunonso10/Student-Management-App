export type {
  AnnouncementItem,
  AssignmentItem,
  AttendanceItem,
  AuthUser,
  ClassItem,
  CourseItem,
  EventItem,
  ExamItem,
  GuardianItem,
  OverviewResponse,
  PublicOverviewResponse,
  ResultItem,
  Role,
  StudentItem,
  SubjectItem,
  TeacherItem,
} from "./types"


const DEFAULT_API_URL = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://student-management-backend-orpin.vercel.app"

const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, "")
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

export function getGuardians(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : ""
  return sendRequest(`/api/guardians${query}`)
}

export function createGuardian(guardianData: {
  firstName: string
  lastName: string
  email: string
  password: string
  gender?: string
  phoneNumber?: string
  idType?: string
  studentIds?: string[]
}) {
  return sendRequest("/api/guardians", "POST", guardianData)
}

export function linkGuardianStudents(guardianId: string, studentIds: string[]) {
  return sendRequest(`/api/guardians/${guardianId}/link-students`, "PUT", { studentIds })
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

export function getCourses(filters?: { status?: string; type?: string; search?: string }) {
  const params = new URLSearchParams()
  if (filters?.status) params.set("status", filters.status)
  if (filters?.type) params.set("type", filters.type)
  if (filters?.search) params.set("search", filters.search)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/courses${query}`)
}

export function createCourse(courseData: {
  courseName: string
  courseCode: string
  courseType: string
  courseStatus?: string
  classIds?: string[]
  subjectIds?: string[]
  teacherIds?: string[]
}) {
  return sendRequest("/api/courses", "POST", courseData)
}

export function getExams(filters?: { classId?: string; status?: string; search?: string }) {
  const params = new URLSearchParams()
  if (filters?.classId) params.set("classId", filters.classId)
  if (filters?.status) params.set("status", filters.status)
  if (filters?.search) params.set("search", filters.search)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/exams${query}`)
}

export function createExam(examData: {
  title: string
  subject: string
  examType: string
  classId: string
  teacherId?: string
  examDate: string
  startTime: string
  endTime: string
  duration: number
  totalMark: number
  passMark: number
  instruction?: string
}) {
  return sendRequest("/api/exams", "POST", examData)
}

export function updateExamStatus(examId: string, status: string) {
  return sendRequest(`/api/exams/${examId}/status`, "PUT", { status })
}

export function getAssignments(filters?: { classId?: string; type?: string; search?: string }) {
  const params = new URLSearchParams()
  if (filters?.classId) params.set("classId", filters.classId)
  if (filters?.type) params.set("type", filters.type)
  if (filters?.search) params.set("search", filters.search)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/assignments${query}`)
}

export function createAssignment(assignmentData: {
  title: string
  type: string
  score: number
  submissionType: string
  allowedFileType: string
  classId?: string
  subjectId?: string
  dueDate?: string
  instructions?: string
}) {
  return sendRequest("/api/assignments", "POST", assignmentData)
}

export function getAttendance(filters?: { classId?: string; date?: string; status?: string }) {
  const params = new URLSearchParams()
  if (filters?.classId) params.set("classId", filters.classId)
  if (filters?.date) params.set("date", filters.date)
  if (filters?.status) params.set("status", filters.status)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/attendance${query}`)
}

export function markAttendance(payload: {
  classId: string
  date: string
  records: { studentId: string; status: string; note?: string }[]
}) {
  return sendRequest("/api/attendance", "POST", payload)
}

export function getAnnouncements(filters?: { category?: string; targetAudience?: string; search?: string }) {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.targetAudience) params.set("targetAudience", filters.targetAudience)
  if (filters?.search) params.set("search", filters.search)

  const query = params.toString() ? `?${params.toString()}` : ""
  return sendRequest(`/api/announcements${query}`)
}

export function createAnnouncement(data: {
  title: string
  description: string
  category: string
  targetAudience: string
  expiresAt?: string
}) {
  return sendRequest("/api/announcements", "POST", data)
}

export function deleteAnnouncement(id: string) {
  return sendRequest(`/api/announcements/${id}`, "DELETE")
}

export function getEvents(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : ""
  return sendRequest(`/api/events${query}`)
}

export function createEvent(data: {
  title: string
  description?: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  location?: string
  classIds?: string[]
}) {
  return sendRequest("/api/events", "POST", data)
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


export function getPublicOverview() {
  return sendRequest("/api/public/overview")
}

export function submitContactInquiry(data: {
  name: string
  email: string
  subject: string
  message: string
}) {
  return sendRequest("/api/public/contact", "POST", data)
}
