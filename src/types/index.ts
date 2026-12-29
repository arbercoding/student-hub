export type ViewId =
  | 'dashboard'
  | 'grades'
  | 'simulator'
  | 'scholarships'
  | 'calendar'
  | 'assignments'
  | 'timetable';

export type SubjectStatus = 'completed' | 'in_progress' | 'planned';

export interface Subject {
  id: string;
  code: string;
  name: string;
  semester: number; // e.g., 1, 2, 3, 4...
  academicYear: string; // e.g., "2024/2025"
  ects: number; // positive number (usually 3, 4, 5, 6, etc.)
  grade: number | null; // 10-point scale (1-10 or 4-10); null if not yet graded
  status: SubjectStatus;
  notes?: string;
}

export interface Exam {
  id: string;
  subjectName: string;
  subjectCode?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  room: string;
  type: 'Midterm' | 'Final' | 'Quiz' | 'Oral' | 'Project Defense';
  color: AccentColor;
  notes?: string;
}

export type AssignmentPriority = 'low' | 'medium' | 'high' | 'urgent';
export type AssignmentStatus = 'todo' | 'in_progress' | 'done';

export interface Assignment {
  id: string;
  title: string;
  subjectName: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  priority: AssignmentPriority;
  status: AssignmentStatus;
  description?: string;
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export type ClassType = 'Lecture' | 'Lab' | 'Seminar';

export type AccentColor = 'teal' | 'blue' | 'amber' | 'rose' | 'emerald' | 'slate';

export interface ClassSession {
  id: string;
  subjectName: string;
  subjectCode?: string;
  day: DayOfWeek;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  room: string;
  instructor: string;
  type: ClassType;
  color: AccentColor;
}

export interface ScholarshipTier {
  id: string;
  name: string;
  provider: string;
  minGpa: number; // out of 10
  minEarnedEcts: number;
  allowFailedSubjects: boolean;
  annualAmount: number; // EUR
  currency: string;
  notes?: string;
}

export interface AcademicSettings {
  studentName: string;
  program: string;
  university: string;
  totalDegreeEcts: number; // e.g., 180 for Bachelor
  passingGrade: number; // default 5 in 10-point ECTS system
  includeFailedInGpa: boolean; // whether graded subjects below passingGrade are included in GPA
  maxGrade: number; // 10
  minGrade: number; // 1 (or 4)
}

export interface SimulatedCourse {
  id: string;
  name: string;
  ects: number;
  grade: number;
}

export interface StudentData {
  version: number;
  subjects: Subject[];
  exams: Exam[];
  assignments: Assignment[];
  classes: ClassSession[];
  scholarships: ScholarshipTier[];
  simulatedCourses: SimulatedCourse[];
  settings: AcademicSettings;
}

export interface GpaSummary {
  gpa: number; // weighted GPA rounded to 2 decimals (unrounded stored in rawGpa)
  rawGpa: number;
  simpleAverage: number; // unweighted average of graded included subjects
  gradedCount: number;
  passedCount: number;
  failedCount: number;
  inProgressCount: number;
  plannedCount: number;
  earnedEcts: number; // ECTS from passed subjects (grade >= passingGrade)
  attemptedEcts: number; // ECTS from all graded subjects included in GPA
  failedEcts: number;
  inProgressEcts: number;
  plannedEcts: number;
  totalListedEcts: number;
  weightedPoints: number; // sum(grade * ects) for included subjects
  highestGrade: number | null;
  lowestGrade: number | null;
}

export interface SemesterSummary {
  semester: number;
  label: string;
  academicYear: string;
  gpa: number;
  cumulativeGpa: number;
  earnedEcts: number;
  attemptedEcts: number;
  subjectCount: number;
  gradedCount: number;
  passedCount: number;
  failedCount: number;
}

export interface GradeDistributionBucket {
  grade: number;
  label: string;
  count: number;
  ects: number;
  isPassing: boolean;
}

export interface TargetGpaResult {
  status: 'already_met' | 'achievable' | 'impossible_high' | 'invalid';
  requiredAverage: number;
  maxPossibleGpa: number;
  minPossibleGpa: number;
  currentGpa: number;
  currentPoints: number;
  currentEcts: number;
  futureEcts: number;
  targetGpa: number;
  message: string;
}

export interface ScholarshipEvaluation {
  tier: ScholarshipTier;
  eligible: boolean;
  gpaMet: boolean;
  ectsMet: boolean;
  noFailMet: boolean;
  gpaGap: number; // positive means user needs this much more GPA
  ectsGap: number; // positive means user needs this many more ECTS
  failedCount: number;
}
