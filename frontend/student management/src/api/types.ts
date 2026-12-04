export type Role = "Admin" | "Teacher" | "Student" | "Guardian"

export interface AuthUser {
  id: string
  profileId?: string | null
  firstName: string
  lastName: string
  email: string
  photo: string
  role: Role
  isActive?: boolean
}

export interface ClassItem {
  id: string
  className: string
  classCode: string
  academicYear: string
  grade: number | null
  studentCount: number
  teachers: { id: string; name: string }[]
}

export interface StudentItem {
  id: string
  userId: string | null
  firstName: string
  lastName: string
  email: string
  gender: string
  isActive: boolean
  photo: string
  emergencyContacts: string
  class: {
    id: string
    className: string
    classCode: string
    academicYear: string
  } | null
}

export interface TeacherItem {
  id: string
  userId: string | null
  firstName: string
  lastName: string
  email: string
  isActive: boolean
  class: {
    id: string
    className: string
    classCode: string
  } | null
}

export interface SubjectItem {
  id: string
  name: string
  code: string
  class: { id: string; className: string; classCode: string } | null
  teacher: { id: string; name: string } | null
}

export interface ResultItem {
  id: string
  examTitle: string
  term: string
  score: number
  totalMarks: number
  grade: "A" | "B" | "C" | "D" | "F"
  remarks: string
  student: { id: string; name: string; email: string } | null
  class: { id: string; className: string; classCode: string } | null
  subject: { id: string; name: string; code: string } | null
  createdAt: string
}

export interface OverviewResponse {
  success: boolean
  role: Role
  stats: {
    studentCount: number
    teacherCount: number
    classCount: number
    subjectCount: number
    resultCount: number
    avgPercentage: number
    passRate: number
  }
  recentResults: {
    id: string
    examTitle: string
    score: number
    totalMarks: number
    grade: string
    studentName: string
    subjectName: string
    className: string
  }[]
}
