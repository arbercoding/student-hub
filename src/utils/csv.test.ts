import { describe, expect, it } from 'vitest';
import type { AcademicSettings, Subject } from '../types';
import { escapeCsvCell, generateGradesCsv, parseJsonBackup } from './csv';
import { calculateGpaSummary } from './gpa';

describe('escapeCsvCell', () => {
  it('quotes cells containing commas, quotes, or newlines', () => {
    expect(escapeCsvCell('Data Structures, Lab')).toBe('"Data Structures, Lab"');
    expect(escapeCsvCell('Says "Hi"')).toBe('"Says ""Hi"""');
    expect(escapeCsvCell('Line1\nLine2')).toBe('"Line1\nLine2"');
  });

  it('neutralizes CSV formula injection characters', () => {
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell('+123')).toBe("'+123");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@evil')).toBe("'@evil");
  });

  it('leaves numeric values unquoted and unprefixed', () => {
    expect(escapeCsvCell(9.5)).toBe('9.5');
    expect(escapeCsvCell(-2)).toBe('-2');
    expect(escapeCsvCell(null)).toBe('');
  });
});

describe('generateGradesCsv', () => {
  it('includes sorted subject rows and summary metrics', () => {
    const subjects: Subject[] = [
      { id: '2', code: 'CS102', name: 'Algorithms, II', semester: 2, academicYear: '2025/2026', ects: 6, grade: 9, status: 'completed' },
      { id: '1', code: 'CS101', name: 'Calculus I', semester: 1, academicYear: '2024/2025', ects: 6, grade: 8, status: 'completed' },
    ];
    const settings: AcademicSettings = {
      studentName: 'Elena',
      program: 'BSc CS',
      university: 'Polytechnic',
      totalDegreeEcts: 180,
      passingGrade: 5,
      includeFailedInGpa: true,
      maxGrade: 10,
      minGrade: 1,
    };
    const summary = calculateGpaSummary(subjects, settings);
    const csv = generateGradesCsv(subjects, summary, settings);
    const lines = csv.split('\r\n');
    expect(lines[0]).toContain('Code,Subject,Semester');
    expect(lines[1]).toContain('CS101,Calculus I,1');
    expect(lines[2]).toContain('"Algorithms, II"');
    expect(csv).toContain('Weighted GPA (10-pt),8.50');
    expect(csv).toContain('Earned ECTS,12');
  });
});

describe('parseJsonBackup', () => {
  it('rejects malformed or missing subjects payloads', () => {
    expect(parseJsonBackup('not json')).toBeNull();
    expect(parseJsonBackup('{}')).toBeNull();
  });

  it('accepts valid StudentData JSON backups', () => {
    const valid = JSON.stringify({
      version: 1,
      subjects: [],
      settings: {
        studentName: 'Test',
        program: 'CS',
        university: 'Uni',
        totalDegreeEcts: 180,
        passingGrade: 5,
        includeFailedInGpa: true,
        maxGrade: 10,
        minGrade: 1,
      },
    });
    const parsed = parseJsonBackup(valid);
    expect(parsed).not.toBeNull();
    expect(parsed?.settings.studentName).toBe('Test');
  });
});
