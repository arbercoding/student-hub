import { describe, expect, it } from 'vitest';
import type { ScholarshipTier, SimulatedCourse, Subject } from '../types';
import {
  calculateGpaSummary,
  calculateGradeDistribution,
  calculateRequiredGradeForTarget,
  calculateSemesterSummaries,
  evaluateScholarships,
  getGradeLabel,
  simulateFutureGpa,
} from './gpa';

const baseSubjects: Subject[] = [
  { id: '1', code: 'CS101', name: 'Intro to CS', semester: 1, academicYear: '2024/2025', ects: 6, grade: 9, status: 'completed' },
  { id: '2', code: 'MA101', name: 'Calculus I', semester: 1, academicYear: '2024/2025', ects: 6, grade: 8, status: 'completed' },
  { id: '3', code: 'CS102', name: 'Algorithms', semester: 2, academicYear: '2024/2025', ects: 5, grade: 10, status: 'completed' },
  { id: '4', code: 'PH101', name: 'Physics', semester: 2, academicYear: '2024/2025', ects: 3, grade: 4, status: 'completed' }, // failed
  { id: '5', code: 'CS201', name: 'Databases', semester: 3, academicYear: '2025/2026', ects: 6, grade: null, status: 'in_progress' },
  { id: '6', code: 'CS202', name: 'Networks', semester: 4, academicYear: '2025/2026', ects: 5, grade: null, status: 'planned' },
];

describe('calculateGpaSummary', () => {
  it('computes weighted GPA including failed grades accurately', () => {
    const summary = calculateGpaSummary(baseSubjects, {
      passingGrade: 5,
      includeFailedInGpa: true,
      maxGrade: 10,
    });
    // Weighted points: 9*6 + 8*6 + 10*5 + 4*3 = 54 + 48 + 50 + 12 = 164
    // Attempted ECTS: 6 + 6 + 5 + 3 = 20
    // GPA = 164 / 20 = 8.20
    expect(summary.weightedPoints).toBe(164);
    expect(summary.attemptedEcts).toBe(20);
    expect(summary.earnedEcts).toBe(17); // Physics (3 ECTS, grade 4) is NOT earned
    expect(summary.failedEcts).toBe(3);
    expect(summary.inProgressEcts).toBe(6);
    expect(summary.plannedEcts).toBe(5);
    expect(summary.totalListedEcts).toBe(31);
    expect(summary.gpa).toBe(8.2);
    expect(summary.simpleAverage).toBe(7.75); // (9+8+10+4)/4
    expect(summary.gradedCount).toBe(4);
    expect(summary.passedCount).toBe(3);
    expect(summary.failedCount).toBe(1);
    expect(summary.highestGrade).toBe(10);
    expect(summary.lowestGrade).toBe(4);
  });

  it('excludes failed grades from GPA when includeFailedInGpa is false', () => {
    const summary = calculateGpaSummary(baseSubjects, {
      passingGrade: 5,
      includeFailedInGpa: false,
      maxGrade: 10,
    });
    // Passed only: 9*6 + 8*6 + 10*5 = 152, ECTS = 17
    expect(summary.attemptedEcts).toBe(17);
    expect(summary.earnedEcts).toBe(17);
    expect(summary.failedCount).toBe(1);
    expect(summary.gpa).toBe(8.94); // 152 / 17 = 8.9411...
  });

  it('handles empty subjects gracefully without NaN', () => {
    const summary = calculateGpaSummary([], {
      passingGrade: 5,
      includeFailedInGpa: true,
      maxGrade: 10,
    });
    expect(summary.gpa).toBe(0);
    expect(summary.rawGpa).toBe(0);
    expect(summary.simpleAverage).toBe(0);
    expect(summary.highestGrade).toBeNull();
    expect(summary.lowestGrade).toBeNull();
  });

  it('correctly weights unequal ECTS credits vs simple average', () => {
    const subjects: Subject[] = [
      { id: 'a', code: 'A', name: 'Big Course', semester: 1, academicYear: '2025/2026', ects: 10, grade: 10, status: 'completed' },
      { id: 'b', code: 'B', name: 'Small Course', semester: 1, academicYear: '2025/2026', ects: 2, grade: 5, status: 'completed' },
    ];
    const summary = calculateGpaSummary(subjects);
    // (10*10 + 2*5) / 12 = 110 / 12 = 9.1666 -> 9.17
    expect(summary.gpa).toBe(9.17);
    expect(summary.simpleAverage).toBe(7.5);
  });

  it('supports decimal grades on the 10-point scale', () => {
    const subjects: Subject[] = [
      { id: 'a', code: 'A', name: 'Math', semester: 1, academicYear: '2025/2026', ects: 6, grade: 8.5, status: 'completed' },
      { id: 'b', code: 'B', name: 'Logic', semester: 1, academicYear: '2025/2026', ects: 4, grade: 9.25, status: 'completed' },
    ];
    const summary = calculateGpaSummary(subjects);
    // (51 + 37) / 10 = 8.8
    expect(summary.gpa).toBe(8.8);
  });

  it('respects custom passingGrade threshold', () => {
    const subjects: Subject[] = [
      { id: 'a', code: 'A', name: 'Law', semester: 1, academicYear: '2025/2026', ects: 6, grade: 5, status: 'completed' },
    ];
    const strict = calculateGpaSummary(subjects, { passingGrade: 6, includeFailedInGpa: true, maxGrade: 10 });
    expect(strict.earnedEcts).toBe(0);
    expect(strict.failedCount).toBe(1);
    const standard = calculateGpaSummary(subjects, { passingGrade: 5, includeFailedInGpa: true, maxGrade: 10 });
    expect(standard.earnedEcts).toBe(6);
    expect(standard.passedCount).toBe(1);
  });
});

describe('calculateSemesterSummaries', () => {
  it('computes per-semester and running cumulative GPA in chronological order', () => {
    const list = calculateSemesterSummaries(baseSubjects, {
      passingGrade: 5,
      includeFailedInGpa: true,
      maxGrade: 10,
    });
    expect(list).toHaveLength(4);
    expect(list[0].semester).toBe(1);
    expect(list[0].gpa).toBe(8.5); // (54+48)/12 = 8.5
    expect(list[0].cumulativeGpa).toBe(8.5);

    expect(list[1].semester).toBe(2);
    expect(list[1].gpa).toBe(7.75); // (50+12)/8 = 7.75
    expect(list[1].cumulativeGpa).toBe(8.2); // 164/20

    expect(list[2].semester).toBe(3);
    expect(list[2].gradedCount).toBe(0);
    expect(list[2].cumulativeGpa).toBe(8.2);
  });
});

describe('calculateGradeDistribution', () => {
  it('groups grades into buckets from 4 to 10 with counts and ECTS', () => {
    const buckets = calculateGradeDistribution(baseSubjects, 5, 10);
    expect(buckets.map((b) => b.grade)).toEqual([4, 5, 6, 7, 8, 9, 10]);
    expect(buckets.find((b) => b.grade === 4)).toMatchObject({ count: 1, ects: 3, isPassing: false });
    expect(buckets.find((b) => b.grade === 10)).toMatchObject({ count: 1, ects: 5, isPassing: true });
    expect(buckets.find((b) => b.grade === 7)).toMatchObject({ count: 0, ects: 0, isPassing: true });
  });
});

describe('simulateFutureGpa', () => {
  it('projects GPA after hypothetical future courses', () => {
    const current = calculateGpaSummary(baseSubjects); // 164 pts, 20 ECTS, 8.20 GPA
    const future: SimulatedCourse[] = [
      { id: 's1', name: 'OS', ects: 5, grade: 10 },
      { id: 's2', name: 'Web', ects: 5, grade: 9 },
    ];
    const sim = simulateFutureGpa(current, future, 5, true, 10);
    // New points = 164 + 50 + 45 = 259, New ECTS = 30 -> 259/30 = 8.6333 -> 8.63
    expect(sim.addedEcts).toBe(10);
    expect(sim.simulatedOnlyGpa).toBe(9.5);
    expect(sim.projectedGpa).toBe(8.63);
    expect(sim.deltaGpa).toBe(0.43);
  });

  it('returns current GPA unchanged when simulation list is empty', () => {
    const current = calculateGpaSummary(baseSubjects);
    const sim = simulateFutureGpa(current, [], 5, true, 10);
    expect(sim.projectedGpa).toBe(8.2);
    expect(sim.deltaGpa).toBe(0);
  });
});

describe('calculateRequiredGradeForTarget', () => {
  it('solves achievable target GPA accurately and rounds up safely', () => {
    // Current: 164 pts, 20 ECTS (8.20 GPA). Target: 8.50 over 20 future ECTS.
    // Needed: 8.5 * 40 - 164 = 176 pts => 176 / 20 = 8.80
    const current = calculateGpaSummary(baseSubjects);
    const res = calculateRequiredGradeForTarget(current, 8.5, 20);
    expect(res.status).toBe('achievable');
    expect(res.requiredAverage).toBe(8.8);
    // Verify rounding up guarantees target is met
    const check = (current.weightedPoints + res.requiredAverage * 20) / (current.attemptedEcts + 20);
    expect(check).toBeGreaterThanOrEqual(8.5);
  });

  it('detects impossible target GPA above 10.0', () => {
    const current = calculateGpaSummary(baseSubjects); // 164 pts, 20 ECTS
    // Target 9.5 with only 10 ECTS => (9.5*30 - 164)/10 = 12.1
    const res = calculateRequiredGradeForTarget(current, 9.5, 10);
    expect(res.status).toBe('impossible_high');
    expect(res.maxPossibleGpa).toBe(8.8); // (164 + 100)/30 = 8.8
  });

  it('detects when target is already comfortably achievable at minimum pass', () => {
    const current = { weightedPoints: 285, attemptedEcts: 30, rawGpa: 9.5 };
    const res = calculateRequiredGradeForTarget(current, 8.0, 10, { passingGrade: 5, minGrade: 5 });
    expect(res.status).toBe('already_met');
    expect(res.minPossibleGpa).toBe(8.38); // (285 + 50)/40 = 8.375
  });

  it('works with zero current ECTS (brand new student)', () => {
    const empty = calculateGpaSummary([]);
    const res = calculateRequiredGradeForTarget(empty, 9.0, 30);
    expect(res.status).toBe('achievable');
    expect(res.requiredAverage).toBe(9.0);
  });

  it('rejects invalid inputs', () => {
    const current = calculateGpaSummary(baseSubjects);
    expect(calculateRequiredGradeForTarget(current, 10.5, 20).status).toBe('invalid');
    expect(calculateRequiredGradeForTarget(current, 8.5, 0).status).toBe('invalid');
    expect(calculateRequiredGradeForTarget(current, -1, 10).status).toBe('invalid');
  });
});

describe('evaluateScholarships', () => {
  it('evaluates GPA, ECTS, and no-fail rules accurately', () => {
    const summary = calculateGpaSummary(baseSubjects); // GPA 8.20, earnedEcts 17, failedCount 1
    const tiers: ScholarshipTier[] = [
      { id: 't1', name: 'Tier A', provider: 'Uni', minGpa: 8.0, minEarnedEcts: 15, allowFailedSubjects: true, annualAmount: 1000, currency: 'EUR' },
      { id: 't2', name: 'Tier B', provider: 'Uni', minGpa: 8.0, minEarnedEcts: 15, allowFailedSubjects: false, annualAmount: 1500, currency: 'EUR' },
      { id: 't3', name: 'Tier C', provider: 'State', minGpa: 9.0, minEarnedEcts: 30, allowFailedSubjects: false, annualAmount: 2500, currency: 'EUR' },
    ];
    const results = evaluateScholarships(summary, tiers);
    expect(results[0]).toMatchObject({ eligible: true, gpaMet: true, ectsMet: true, noFailMet: true, gpaGap: 0, ectsGap: 0 });
    expect(results[1]).toMatchObject({ eligible: false, gpaMet: true, ectsMet: true, noFailMet: false });
    expect(results[2]).toMatchObject({ eligible: false, gpaMet: false, ectsMet: false, noFailMet: false, gpaGap: 0.8, ectsGap: 13 });
  });
});

describe('getGradeLabel', () => {
  it('maps 10-point grades to descriptors', () => {
    expect(getGradeLabel(10)).toBe('Excellent');
    expect(getGradeLabel(9)).toBe('Very Good');
    expect(getGradeLabel(8)).toBe('Good');
    expect(getGradeLabel(7)).toBe('Satisfactory');
    expect(getGradeLabel(5)).toBe('Pass');
    expect(getGradeLabel(4)).toBe('Fail');
    expect(getGradeLabel(null)).toBe('Ungraded');
  });
});
