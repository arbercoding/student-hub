import type { StudentData } from '../types';
import { addDays, toDateKey } from '../utils/dates';

export function createSeedData(): StudentData {
  const today = new Date();
  const rel = (days: number) => toDateKey(addDays(today, days));

  return {
    version: 1,
    settings: {
      studentName: 'Student',
      program: 'BSc Computer Engineering',
      university: 'Example University',
      totalDegreeEcts: 180,
      passingGrade: 5,
      includeFailedInGpa: true,
      maxGrade: 10,
      minGrade: 1,
    },
    subjects: [
      // Semester 1
      { id: 'sub_1', code: 'MATH101', name: 'Calculus I', semester: 1, academicYear: '2024/2025', ects: 6, grade: 8, status: 'completed', notes: 'Strong midterm, steady final' },
      { id: 'sub_2', code: 'CS101', name: 'Programming Fundamentals', semester: 1, academicYear: '2024/2025', ects: 6, grade: 10, status: 'completed', notes: 'C programming & memory model' },
      { id: 'sub_3', code: 'PHYS101', name: 'General Physics', semester: 1, academicYear: '2024/2025', ects: 5, grade: 7, status: 'completed' },
      { id: 'sub_4', code: 'CS103', name: 'Digital Logic Design', semester: 1, academicYear: '2024/2025', ects: 6, grade: 9, status: 'completed' },
      { id: 'sub_5', code: 'ENG101', name: 'Academic English', semester: 1, academicYear: '2024/2025', ects: 4, grade: 9, status: 'completed' },
      { id: 'sub_6', code: 'HIST101', name: 'Ethics in Technology', semester: 1, academicYear: '2024/2025', ects: 3, grade: 10, status: 'completed' },
      // Semester 2
      { id: 'sub_7', code: 'MATH102', name: 'Linear Algebra', semester: 2, academicYear: '2024/2025', ects: 6, grade: 8, status: 'completed' },
      { id: 'sub_8', code: 'CS102', name: 'Object-Oriented Programming', semester: 2, academicYear: '2024/2025', ects: 6, grade: 9, status: 'completed' },
      { id: 'sub_9', code: 'MATH104', name: 'Discrete Mathematics', semester: 2, academicYear: '2024/2025', ects: 6, grade: 9, status: 'completed' },
      { id: 'sub_10', code: 'CS106', name: 'Computer Architecture', semester: 2, academicYear: '2024/2025', ects: 6, grade: 8, status: 'completed' },
      { id: 'sub_11', code: 'STAT102', name: 'Probability & Statistics', semester: 2, academicYear: '2024/2025', ects: 6, grade: 7, status: 'completed' },
      // Semester 3
      { id: 'sub_12', code: 'CS201', name: 'Data Structures & Algorithms', semester: 3, academicYear: '2025/2026', ects: 6, grade: 10, status: 'completed', notes: 'Best project in class' },
      { id: 'sub_13', code: 'CS203', name: 'Database Systems', semester: 3, academicYear: '2025/2026', ects: 6, grade: 9, status: 'completed' },
      { id: 'sub_14', code: 'CS205', name: 'Operating Systems', semester: 3, academicYear: '2025/2026', ects: 6, grade: 8, status: 'completed' },
      { id: 'sub_15', code: 'CS207', name: 'Web Engineering', semester: 3, academicYear: '2025/2026', ects: 6, grade: 10, status: 'completed' },
      { id: 'sub_16', code: 'ECON201', name: 'Engineering Economics', semester: 3, academicYear: '2025/2026', ects: 6, grade: 9, status: 'completed' },
      // Semester 4 (in progress)
      { id: 'sub_17', code: 'CS202', name: 'Computer Networks', semester: 4, academicYear: '2025/2026', ects: 6, grade: null, status: 'in_progress', notes: 'Routing & TCP/IP labs' },
      { id: 'sub_18', code: 'CS204', name: 'Software Engineering', semester: 4, academicYear: '2025/2026', ects: 6, grade: null, status: 'in_progress' },
      { id: 'sub_19', code: 'CS206', name: 'Machine Learning Intro', semester: 4, academicYear: '2025/2026', ects: 6, grade: null, status: 'in_progress' },
      { id: 'sub_20', code: 'CS208', name: 'Information Security', semester: 4, academicYear: '2025/2026', ects: 6, grade: null, status: 'in_progress' },
      { id: 'sub_21', code: 'CS210', name: 'Human-Computer Interaction', semester: 4, academicYear: '2025/2026', ects: 6, grade: null, status: 'planned' },
    ],
    exams: [
      { id: 'ex_1', subjectName: 'Computer Networks', subjectCode: 'CS202', date: rel(3), time: '09:30', room: 'Hall B-204', type: 'Midterm', color: 'teal', notes: 'OSI layers, subnetting & TCP congestion control' },
      { id: 'ex_2', subjectName: 'Machine Learning Intro', subjectCode: 'CS206', date: rel(8), time: '11:00', room: 'Lab 3-A', type: 'Quiz', color: 'blue', notes: 'Linear/logistic regression and evaluation metrics' },
      { id: 'ex_3', subjectName: 'Software Engineering', subjectCode: 'CS204', date: rel(15), time: '14:00', room: 'Auditorium 1', type: 'Project Defense', color: 'amber', notes: 'Sprint 3 demo + architecture slides' },
      { id: 'ex_4', subjectName: 'Information Security', subjectCode: 'CS208', date: rel(24), time: '10:00', room: 'Hall C-102', type: 'Final', color: 'rose', notes: 'Symmetric/asymmetric crypto, TLS & web threats' },
      { id: 'ex_5', subjectName: 'Human-Computer Interaction', subjectCode: 'CS210', date: rel(32), time: '13:00', room: 'Studio 2', type: 'Oral', color: 'emerald', notes: 'Usability heuristics walkthrough' },
    ],
    assignments: [
      { id: 'asg_1', title: 'Subnetting & Wireshark Lab Report', subjectName: 'Computer Networks', dueDate: rel(1), dueTime: '23:59', priority: 'urgent', status: 'in_progress', description: 'Capture HTTP/TLS handshake and annotate packet sequence.' },
      { id: 'asg_2', title: 'UML Sequence Diagrams', subjectName: 'Software Engineering', dueDate: rel(4), dueTime: '18:00', priority: 'high', status: 'todo', description: 'Model authentication and grade export workflows.' },
      { id: 'asg_3', title: 'Housing Price Regression Notebook', subjectName: 'Machine Learning Intro', dueDate: rel(7), dueTime: '23:59', priority: 'medium', status: 'in_progress', description: 'Compare Ridge, Lasso and baseline OLS with 5-fold CV.' },
      { id: 'asg_4', title: 'OWASP Top 10 Threat Summary', subjectName: 'Information Security', dueDate: rel(11), dueTime: '17:00', priority: 'low', status: 'todo', description: 'Two-page briefing on XSS and CSRF mitigation.' },
      { id: 'asg_5', title: 'Accessibility Contrast Audit', subjectName: 'Human-Computer Interaction', dueDate: rel(-2), dueTime: '23:59', priority: 'medium', status: 'done', description: 'Checked WCAG AA contrast ratios across mobile screens.' },
      { id: 'asg_6', title: 'Git Branching Strategy Doc', subjectName: 'Software Engineering', dueDate: rel(-5), dueTime: '16:00', priority: 'low', status: 'done', description: 'Submitted team workflow guide on portal.' },
    ],
    classes: [
      { id: 'cls_1', subjectName: 'Computer Networks', subjectCode: 'CS202', day: 'Mon', startTime: '09:00', endTime: '10:30', room: 'B-204', instructor: 'Prof. D. Leka', type: 'Lecture', color: 'teal' },
      { id: 'cls_2', subjectName: 'Software Engineering', subjectCode: 'CS204', day: 'Mon', startTime: '11:00', endTime: '12:30', room: 'A-108', instructor: 'Prof. E. Kola', type: 'Lecture', color: 'amber' },
      { id: 'cls_3', subjectName: 'Machine Learning Intro', subjectCode: 'CS206', day: 'Tue', startTime: '10:00', endTime: '11:30', room: 'Lab 3-A', instructor: 'Dr. M. Basha', type: 'Lab', color: 'blue' },
      { id: 'cls_4', subjectName: 'Information Security', subjectCode: 'CS208', day: 'Tue', startTime: '13:00', endTime: '14:30', room: 'C-102', instructor: 'Prof. R. Shehu', type: 'Lecture', color: 'rose' },
      { id: 'cls_5', subjectName: 'Computer Networks', subjectCode: 'CS202', day: 'Wed', startTime: '09:00', endTime: '10:30', room: 'Net Lab 1', instructor: 'A. Prifti', type: 'Lab', color: 'teal' },
      { id: 'cls_6', subjectName: 'Human-Computer Interaction', subjectCode: 'CS210', day: 'Wed', startTime: '12:00', endTime: '13:30', room: 'Studio 2', instructor: 'Dr. K. Dema', type: 'Seminar', color: 'emerald' },
      { id: 'cls_7', subjectName: 'Machine Learning Intro', subjectCode: 'CS206', day: 'Thu', startTime: '09:30', endTime: '11:00', room: 'B-110', instructor: 'Dr. M. Basha', type: 'Lecture', color: 'blue' },
      { id: 'cls_8', subjectName: 'Software Engineering', subjectCode: 'CS204', day: 'Thu', startTime: '14:00', endTime: '15:30', room: 'Lab 2-B', instructor: 'E. Rama', type: 'Lab', color: 'amber' },
      { id: 'cls_9', subjectName: 'Information Security', subjectCode: 'CS208', day: 'Fri', startTime: '10:30', endTime: '12:00', room: 'C-205', instructor: 'Prof. R. Shehu', type: 'Seminar', color: 'rose' },
    ],
    scholarships: [
      {
        id: 'sch_1',
        name: 'Excellence Full Tuition',
        provider: 'University Merit Fund',
        minGpa: 9.0,
        minEarnedEcts: 60,
        allowFailedSubjects: false,
        annualAmount: 1800,
        currency: 'EUR',
        notes: 'Full waiver plus research stipend for top GPA standing.',
      },
      {
        id: 'sch_2',
        name: 'Dean’s Merit Scholarship',
        provider: 'Faculty of Engineering',
        minGpa: 8.5,
        minEarnedEcts: 60,
        allowFailedSubjects: false,
        annualAmount: 900,
        currency: 'EUR',
        notes: 'Partial tuition reduction renewed every academic year.',
      },
      {
        id: 'sch_3',
        name: 'Academic Progress Grant',
        provider: 'National Student Support',
        minGpa: 7.5,
        minEarnedEcts: 45,
        allowFailedSubjects: true,
        annualAmount: 500,
        currency: 'EUR',
        notes: 'Monthly book and living stipend for steady progress.',
      },
      {
        id: 'sch_4',
        name: 'STEM Women Fellowship',
        provider: 'Adriatic Tech Foundation',
        minGpa: 8.8,
        minEarnedEcts: 75,
        allowFailedSubjects: false,
        annualAmount: 2400,
        currency: 'EUR',
        notes: 'Includes mentorship and summer internship placement.',
      },
    ],
    simulatedCourses: [
      { id: 'sim_1', name: 'Computer Networks', ects: 6, grade: 9 },
      { id: 'sim_2', name: 'Software Engineering', ects: 6, grade: 10 },
      { id: 'sim_3', name: 'Machine Learning Intro', ects: 6, grade: 9 },
      { id: 'sim_4', name: 'Information Security', ects: 6, grade: 8 },
    ],
  };
}
