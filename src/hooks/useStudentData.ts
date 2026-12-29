import { useCallback, useEffect, useMemo, useState } from 'react';
import { createSeedData } from '../data/seed';
import type {
  AcademicSettings,
  Assignment,
  ClassSession,
  Exam,
  ScholarshipTier,
  SimulatedCourse,
  StudentData,
  Subject,
} from '../types';
import {
  calculateGpaSummary,
  calculateGradeDistribution,
  calculateSemesterSummaries,
  evaluateScholarships,
} from '../utils/gpa';
import { createId } from '../utils/id';
import { loadStudentData, saveStudentData } from '../utils/storage';

export function useStudentData() {
  const [data, setData] = useState<StudentData>(() => loadStudentData(createSeedData()));

  useEffect(() => {
    saveStudentData(data);
  }, [data]);

  const gpaOptions = useMemo(
    () => ({
      passingGrade: data.settings.passingGrade,
      includeFailedInGpa: data.settings.includeFailedInGpa,
      maxGrade: data.settings.maxGrade,
    }),
    [data.settings.passingGrade, data.settings.includeFailedInGpa, data.settings.maxGrade],
  );

  const summary = useMemo(
    () => calculateGpaSummary(data.subjects, gpaOptions),
    [data.subjects, gpaOptions],
  );

  const semesterSummaries = useMemo(
    () => calculateSemesterSummaries(data.subjects, gpaOptions),
    [data.subjects, gpaOptions],
  );

  const gradeDistribution = useMemo(
    () => calculateGradeDistribution(data.subjects, gpaOptions.passingGrade, gpaOptions.maxGrade),
    [data.subjects, gpaOptions.passingGrade, gpaOptions.maxGrade],
  );

  const scholarshipEvaluations = useMemo(
    () => evaluateScholarships(summary, data.scholarships),
    [summary, data.scholarships],
  );

  // Subject CRUD
  const addSubject = useCallback((subject: Omit<Subject, 'id'>) => {
    setData((prev) => ({
      ...prev,
      subjects: [...prev.subjects, { ...subject, id: createId('sub') }],
    }));
  }, []);

  const updateSubject = useCallback((id: string, patch: Partial<Omit<Subject, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id),
    }));
  }, []);

  // Exam CRUD
  const addExam = useCallback((exam: Omit<Exam, 'id'>) => {
    setData((prev) => ({
      ...prev,
      exams: [...prev.exams, { ...exam, id: createId('ex') }],
    }));
  }, []);

  const updateExam = useCallback((id: string, patch: Partial<Omit<Exam, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      exams: prev.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }, []);

  const deleteExam = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== id),
    }));
  }, []);

  // Assignment CRUD
  const addAssignment = useCallback((assignment: Omit<Assignment, 'id'>) => {
    setData((prev) => ({
      ...prev,
      assignments: [...prev.assignments, { ...assignment, id: createId('asg') }],
    }));
  }, []);

  const updateAssignment = useCallback((id: string, patch: Partial<Omit<Assignment, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const deleteAssignment = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
    }));
  }, []);

  // Class timetable CRUD
  const addClass = useCallback((session: Omit<ClassSession, 'id'>) => {
    setData((prev) => ({
      ...prev,
      classes: [...prev.classes, { ...session, id: createId('cls') }],
    }));
  }, []);

  const updateClass = useCallback((id: string, patch: Partial<Omit<ClassSession, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteClass = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      classes: prev.classes.filter((c) => c.id !== id),
    }));
  }, []);

  // Scholarship CRUD
  const addScholarship = useCallback((tier: Omit<ScholarshipTier, 'id'>) => {
    setData((prev) => ({
      ...prev,
      scholarships: [...prev.scholarships, { ...tier, id: createId('sch') }],
    }));
  }, []);

  const updateScholarship = useCallback((id: string, patch: Partial<Omit<ScholarshipTier, 'id'>>) => {
    setData((prev) => ({
      ...prev,
      scholarships: prev.scholarships.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteScholarship = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      scholarships: prev.scholarships.filter((t) => t.id !== id),
    }));
  }, []);

  // Simulated courses
  const setSimulatedCourses = useCallback((courses: SimulatedCourse[]) => {
    setData((prev) => ({ ...prev, simulatedCourses: courses }));
  }, []);

  // Settings & Data Management
  const updateSettings = useCallback((patch: Partial<AcademicSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const importData = useCallback((incoming: StudentData) => {
    setData(incoming);
  }, []);

  const resetToSeed = useCallback(() => {
    setData(createSeedData());
  }, []);

  const clearAllData = useCallback(() => {
    setData((prev) => ({
      ...prev,
      subjects: [],
      exams: [],
      assignments: [],
      classes: [],
      simulatedCourses: [],
    }));
  }, []);

  return {
    data,
    summary,
    semesterSummaries,
    gradeDistribution,
    scholarshipEvaluations,
    addSubject,
    updateSubject,
    deleteSubject,
    addExam,
    updateExam,
    deleteExam,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    addClass,
    updateClass,
    deleteClass,
    addScholarship,
    updateScholarship,
    deleteScholarship,
    setSimulatedCourses,
    updateSettings,
    importData,
    resetToSeed,
    clearAllData,
  };
}
