export type Role = "Admin" | "Teacher" | "Student" | "Guardian"

export interface AuthUser {
  id: string
  profileId?: string | null
  classId?: string | null
  linkedStudentIds?: string[]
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

export interface GuardianItem {
  id: string
  userId: string | null
  firstName: string
  lastName: string
  email: string
  gender: string
  phoneNumber: string
  isActive: boolean
  idType: "NIN" | "Drivers License" | "PassPort" | "Others"
  photo: string
  students: {
    id: string
    firstName: string
    lastName: string
    email: string
    className: string
  }[]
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

export interface CourseItem {
  id: string
  courseName: string
  courseCode: string
  courseType: "Core" | "Elective" | "Optional"
  courseStatus: "Active" | "Inactive"
  classes: { id: string; className: string; classCode: string }[]
  subjects: { id: string; name: string; code: string }[]
  teachers: { id: string; name: string }[]
  studentCount: number
}

export interface ExamItem {
  id: string
  title: string
  subject: string
  examType: "Mid" | "Final" | "Quiz" | "Others"
  class: { id: string; className: string; classCode: string } | null
  teacher: { id: string; name: string } | null
  examDate: string
  startTime: string
  endTime: string
  duration: number
  totalMark: number
  passMark: number
  status: "Completed" | "Ongoing" | "Scheduled" | "Cancelled"
  instruction: string
}

export interface AssignmentItem {
  id: string
  name: string
  title: string
  type: "Homework" | "project" | "lab" | "quiz" | "Essay" | "Group Work"
  score: number
  submissionType: "ONLINE_FILE" | "ONLINE_TEXT" | "EXTERNAL_URL" | "IN_PERSON"
  allowedFileType: "pdf" | "docx" | "zip"
  class: { id: string; className: string; classCode: string } | null
  subject: { id: string; name: string; code: string } | null
  dueDate: string | null
  instructions: string
}

export interface AttendanceItem {
  id: string
  date: string
  status: "Present" | "Absent" | "Late" | "Excused"
  note: string
  markedAt: string
  class: { id: string; className: string; classCode: string } | null
  student: { id: string; name: string; email: string } | null
}

export interface AnnouncementItem {
  id: string
  title: string
  description: string
  category: "general" | "disciplinary" | "academic"
  targetAudience: "all" | "parents" | "teachers" | "students"
  expiresAt: string | null
  createdAt: string
}

export interface EventItem {
  id: string
  title: string
  description: string
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  location: string
  classes: { id: string; className: string; classCode: string }[]
}

export interface PublicOverviewResponse {
  success: boolean
  stats: {
    studentCount: number
    teacherCount: number
    classCount: number
    subjectCount: number
    courseCount: number
    eventCount: number
  }
  courses: { id: string; courseName: string; courseCode: string; courseType: string }[]
  classes: { id: string; className: string; classCode: string; academicYear: string; grade: number | null }[]
  events: EventItem[]
  announcements: AnnouncementItem[]
  addresses: { id: string; street: string; location: string }[]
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
    guardianCount?: number
    classCount: number
    subjectCount: number
    courseCount?: number
    examCount?: number
    assignmentCount?: number
    announcementCount?: number
    eventCount?: number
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
