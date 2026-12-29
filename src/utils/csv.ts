import type { AcademicSettings, GpaSummary, StudentData, Subject } from '../types';
import { getGradeLabel } from './gpa';

/**
 * Escapes a value according to RFC-4180 and guards against CSV formula injection
 * when opened in Excel or Google Sheets.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Neutralize spreadsheet formulas if the cell starts with =, +, -, @, tab, or CR
  const safe =
    typeof value === 'string' && /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function generateGradesCsv(
  subjects: Subject[],
  summary: GpaSummary,
  settings: AcademicSettings,
): string {
  const headers = [
    'Code',
    'Subject',
    'Semester',
    'Academic Year',
    'ECTS',
    'Grade (10-pt)',
    'Weighted Points',
    'Classification',
    'Status',
    'Notes',
  ];

  const sorted = [...subjects].sort((a, b) => {
    if (a.semester !== b.semester) return a.semester - b.semester;
    return a.name.localeCompare(b.name);
  });

  const rows = sorted.map((s) => {
    const weightedPoints = s.grade !== null ? (s.grade * s.ects).toFixed(2) : '';
    const statusLabel =
      s.status === 'completed'
        ? 'Completed'
        : s.status === 'in_progress'
          ? 'In Progress'
          : 'Planned';

    return [
      s.code,
      s.name,
      s.semester,
      s.academicYear,
      s.ects,
      s.grade !== null ? s.grade.toFixed(1) : '',
      weightedPoints,
      getGradeLabel(s.grade, settings.passingGrade),
      statusLabel,
      s.notes ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const blank = '';
  const summaryRows = [
    ['Summary Metric', 'Value', 'Notes']
      .map(escapeCsvCell)
      .join(','),
    ['Student', settings.studentName || 'Student', settings.program || '']
      .map(escapeCsvCell)
      .join(','),
    ['Weighted GPA (10-pt)', summary.gpa.toFixed(2), settings.includeFailedInGpa ? 'Includes failed grades' : 'Passed grades only']
      .map(escapeCsvCell)
      .join(','),
    ['Simple Average', summary.simpleAverage.toFixed(2), `${summary.gradedCount} graded subjects`]
      .map(escapeCsvCell)
      .join(','),
    ['Earned ECTS', summary.earnedEcts, `Passing grade >= ${settings.passingGrade}`]
      .map(escapeCsvCell)
      .join(','),
    ['Attempted ECTS', summary.attemptedEcts, 'Denominator for weighted GPA']
      .map(escapeCsvCell)
      .join(','),
  ];

  return [headers.map(escapeCsvCell).join(','), ...rows, blank, ...summaryRows].join('\r\n');
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadGradesCsv(
  subjects: Subject[],
  summary: GpaSummary,
  settings: AcademicSettings,
): void {
  const csv = generateGradesCsv(subjects, summary, settings);
  const dateStamp = new Date().toISOString().slice(0, 10);
  // Prepend UTF-8 BOM so Excel parses accented characters cleanly
  downloadFile(`\uFEFF${csv}`, `student-hub-grades-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
}

export function downloadJsonBackup(data: StudentData): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(JSON.stringify(data, null, 2), `student-hub-backup-${dateStamp}.json`, 'application/json');
}

export function parseJsonBackup(raw: string): StudentData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<StudentData>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.subjects) || !parsed.settings || typeof parsed.settings !== 'object') {
      return null;
    }
    return {
      version: typeof parsed.version === 'number' ? parsed.version : 1,
      subjects: parsed.subjects,
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
      classes: Array.isArray(parsed.classes) ? parsed.classes : [],
      scholarships: Array.isArray(parsed.scholarships) ? parsed.scholarships : [],
      simulatedCourses: Array.isArray(parsed.simulatedCourses) ? parsed.simulatedCourses : [],
      settings: parsed.settings,
    };
  } catch {
    return null;
  }
}
