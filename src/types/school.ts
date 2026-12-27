export type UserRole = 'admin' | 'teacher' | 'student' | 'parent';

export type ModuleId =
  | 'overview'
  | 'students'
  | 'teachers'
  | 'parents'
  | 'attendance'
  | 'academics'
  | 'timetable'
  | 'homework'
  | 'exams'
  | 'finance'
  | 'communication'
  | 'library'
  | 'transport'
  | 'automation'
  | 'ai'
  | 'operations'
  | 'analytics'
  | 'settings';

export interface SchoolProfile {
  id: string;
  name: string;
  code: string;
  campus: string;
  address: string;
  city: string;
  academicSession: string;
  principalName: string;
  email: string;
  phone: string;
  workingDays: string[];
  startTime: string;
  endTime: string;
  attendanceThreshold: number;
  currency: string;
  ownerUid: string;
}

export interface StudentRecord {
  id: string;
  studentId: string;
  name: string;
  email: string;
  grade: string;
  section: string;
  rollNo: number;
  gender: 'Male' | 'Female' | 'Other';
  dateOfBirth: string;
  guardianName: string;
  guardianPhone: string;
  address: string;
  admissionDate: string;
  attendancePct: number;
  averageScore: number;
  feeStatus: 'Paid' | 'Pending' | 'Overdue';
  busRoute: string;
  status: 'Active' | 'Transferred' | 'Archived';
  avatar?: string;
}

export interface TeacherRecord {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  subjects: string[];
  classesAssigned: string[];
  workloadHours: number;
  maxWorkloadHours: number;
  attendancePct: number;
  leaveBalance: number;
  performanceScore: number;
  status: 'Active' | 'On Leave' | 'Inactive';
  avatar?: string;
}

export interface ParentRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  relation: string;
  verified: boolean;
  linkedStudentIds: string[];
  linkedStudentNames: string[];
  emergencyContact: string;
  preferredChannel: 'Email' | 'SMS' | 'WhatsApp' | 'Push';
  lastActive: string;
  avatar?: string;
}

export interface ClassRecord {
  id: string;
  name: string;
  grade: string;
  section: string;
  room: string;
  classTeacher: string;
  studentCount: number;
  capacity: number;
  subjects: string[];
  syllabusProgress: number;
  chaptersCompleted: number;
  chaptersTotal: number;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceEntry {
  id: string;
  date: string;
  classId: string;
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  checkInTime?: string;
  note?: string;
}

export interface TimetableSlot {
  id: string;
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri';
  period: number;
  timeRange: string;
  className: string;
  subject: string;
  teacherName: string;
  room: string;
  substituteTeacher?: string;
}

export interface HomeworkRecord {
  id: string;
  title: string;
  className: string;
  subject: string;
  teacherName: string;
  dueDate: string;
  description: string;
  attachmentName?: string;
  submissionsCount: number;
  totalStudents: number;
  status: 'Open' | 'Graded' | 'Overdue';
}

export interface ExamRecord {
  id: string;
  title: string;
  term: string;
  className: string;
  subject: string;
  date: string;
  durationMinutes: number;
  maxMarks: number;
  questionsCount: number;
  status: 'Scheduled' | 'Grading' | 'Published';
  mode: 'Written' | 'Online MCQ' | 'Practical';
}

export interface MarkRecord {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  className: string;
  subject: string;
  score: number;
  maxMarks: number;
  grade: string;
  approved: boolean;
}

export interface FeeInvoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  className: string;
  title: string;
  amount: number;
  discount: number;
  paidAmount: number;
  lateFee: number;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: 'UPI' | 'NetBanking' | 'Card' | 'Online' | 'Bank Transfer' | 'Cash';
  advanceCredit?: number;
  status: 'Paid' | 'Pending' | 'Overdue' | 'Partial';
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  audience: 'All' | 'Parents' | 'Teachers' | 'Students' | 'Class';
  className?: string;
  authorName: string;
  channels: string[];
  priority: 'Normal' | 'Important' | 'Urgent';
  createdAt: string;
  deliveredCount: number;
}

export interface LibraryBook {
  id: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  copies: number;
  available: number;
  issuedTo?: string;
  dueDate?: string;
  status: 'Available' | 'Low Stock' | 'All Issued';
}

export interface TransportRoute {
  id: string;
  routeNo: string;
  routeName: string;
  vehicleNo: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  assigned: number;
  pickupPoints: string[];
  monthlyFee: number;
  status: 'On Time' | 'Delayed' | 'Maintenance';
  lastMaintenance: string;
}

export interface WorkflowRule {
  id: string;
  name: string;
  category: 'Admissions' | 'Attendance' | 'Academics' | 'Finance' | 'Operations' | 'Communication';
  trigger: string;
  condition: string;
  action: string;
  active: boolean;
  approvalRequired: boolean;
  runCount: number;
  lastRun?: string;
  description: string;
}

export interface WorkflowLog {
  id: string;
  workflowId: string;
  workflowName: string;
  triggerEvent: string;
  status: 'Completed' | 'Awaiting Approval' | 'Skipped';
  summary: string;
  timestamp: string;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  module: string;
  actorName: string;
  actorRole: UserRole;
  target: string;
  timestamp: string;
}

export interface SchoolEvent {
  id: string;
  title: string;
  date: string;
  category: 'Academic' | 'Sports' | 'Cultural' | 'Parent Meet' | 'Holiday';
  location: string;
  organizer: string;
  description: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  minThreshold: number;
  location: string;
  unitCost: number;
  status: 'In Stock' | 'Low Stock' | 'Reorder';
}

export interface CertificateRecord {
  id: string;
  certNo: string;
  studentId: string;
  studentName: string;
  className: string;
  type: 'Bonafide' | 'Transfer' | 'Character' | 'Achievement';
  issuedDate: string;
  status: 'Issued' | 'Pending Approval';
}

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  month: string;
  baseSalary: number;
  allowances: number;
  deductions: number;
  netPay: number;
  status: 'Paid' | 'Processing';
}

export interface LeaveRequest {
  id: string;
  applicantName: string;
  role: 'Teacher' | 'Student';
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface GeneratedPaper {
  title: string;
  instructions: string[];
  estimatedMinutes: number;
  questions: {
    number: number;
    type: string;
    marks: number;
    prompt: string;
    options?: string[];
    answer: string;
  }[];
}

export interface SchoolDataState {
  school: SchoolProfile;
  students: StudentRecord[];
  teachers: TeacherRecord[];
  parents: ParentRecord[];
  classes: ClassRecord[];
  attendance: AttendanceEntry[];
  timetable: TimetableSlot[];
  homework: HomeworkRecord[];
  exams: ExamRecord[];
  marks: MarkRecord[];
  fees: FeeInvoice[];
  announcements: AnnouncementRecord[];
  library: LibraryBook[];
  transport: TransportRoute[];
  workflows: WorkflowRule[];
  workflowLogs: WorkflowLog[];
  auditLogs: AuditLogEntry[];
  events: SchoolEvent[];
  inventory: InventoryItem[];
  certificates: CertificateRecord[];
  payroll: PayrollRecord[];
  leaveRequests: LeaveRequest[];
}
