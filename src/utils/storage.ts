import type { StudentData } from '../types';

export const STORAGE_KEY = 'student-hub-data-v1';
export const THEME_STORAGE_KEY = 'student-hub-theme';

export function loadStudentData(fallback: StudentData): StudentData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StudentData>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subjects)) {
      return fallback;
    }
    return {
      version: 1,
      subjects: parsed.subjects,
      exams: Array.isArray(parsed.exams) ? parsed.exams : fallback.exams,
      assignments: Array.isArray(parsed.assignments) ? parsed.assignments : fallback.assignments,
      classes: Array.isArray(parsed.classes) ? parsed.classes : fallback.classes,
      scholarships: Array.isArray(parsed.scholarships) ? parsed.scholarships : fallback.scholarships,
      simulatedCourses: Array.isArray(parsed.simulatedCourses)
        ? parsed.simulatedCourses
        : fallback.simulatedCourses,
      settings: parsed.settings
        ? { ...fallback.settings, ...parsed.settings }
        : fallback.settings,
    };
  } catch {
    return fallback;
  }
}

export function saveStudentData(data: StudentData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
