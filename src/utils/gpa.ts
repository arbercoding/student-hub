import type {
  AcademicSettings,
  GpaSummary,
  GradeDistributionBucket,
  ScholarshipEvaluation,
  ScholarshipTier,
  SemesterSummary,
  SimulatedCourse,
  Subject,
  TargetGpaResult,
} from '../types';

export const DEFAULT_PASSING_GRADE = 5;
export const DEFAULT_MAX_GRADE = 10;
const EPS = 1e-9;

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function isValidGrade(grade: number | null | undefined, maxGrade = DEFAULT_MAX_GRADE): grade is number {
  return (
    typeof grade === 'number' &&
    Number.isFinite(grade) &&
    grade >= 1 &&
    grade <= maxGrade
  );
}

export function isValidEcts(ects: number | null | undefined): ects is number {
  return typeof ects === 'number' && Number.isFinite(ects) && ects > 0;
}

export function formatGpa(value: number | null | undefined, decimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

/**
 * Returns the letter/descriptor classification for a 10-point European/ECTS grade.
 */
export function getGradeLabel(grade: number | null, passingGrade = DEFAULT_PASSING_GRADE): string {
  if (grade === null || !Number.isFinite(grade)) return 'Ungraded';
  if (grade < passingGrade) return 'Fail';
  if (grade >= 9.5) return 'Excellent';
  if (grade >= 8.5) return 'Very Good';
  if (grade >= 7.5) return 'Good';
  if (grade >= 6.5) return 'Satisfactory';
  return 'Pass';
}

/**
 * Calculates weighted GPA (sum(grade * ECTS) / sum(ECTS)) and comprehensive stats
 * on a 10-point grading system.
 *
 * When `includeFailedInGpa` is true (default), graded subjects below `passingGrade`
 * are included in the weighted GPA denominator and numerator, though they do NOT
 * contribute to `earnedEcts`.
 * When `includeFailedInGpa` is false, only passed subjects contribute to GPA.
 */
export function calculateGpaSummary(
  subjects: Subject[],
  options: Pick<AcademicSettings, 'passingGrade' | 'includeFailedInGpa' | 'maxGrade'> = {
    passingGrade: DEFAULT_PASSING_GRADE,
    includeFailedInGpa: true,
    maxGrade: DEFAULT_MAX_GRADE,
  },
): GpaSummary {
  const { passingGrade, includeFailedInGpa, maxGrade } = options;

  let weightedPoints = 0;
  let attemptedEcts = 0;
  let earnedEcts = 0;
  let failedEcts = 0;
  let inProgressEcts = 0;
  let plannedEcts = 0;
  let totalListedEcts = 0;

  let gradedCount = 0;
  let passedCount = 0;
  let failedCount = 0;
  let inProgressCount = 0;
  let plannedCount = 0;
  let simpleGradeSum = 0;
  let highestGrade: number | null = null;
  let lowestGrade: number | null = null;

  for (const subject of subjects) {
    const ects = isValidEcts(subject.ects) ? subject.ects : 0;
    totalListedEcts += ects;

    if (isValidGrade(subject.grade, maxGrade)) {
      const passed = subject.grade + EPS >= passingGrade;

      if (passed) {
        passedCount += 1;
        earnedEcts += ects;
      } else {
        failedCount += 1;
        failedEcts += ects;
      }

      if (passed || includeFailedInGpa) {
        gradedCount += 1;
        weightedPoints += subject.grade * ects;
        attemptedEcts += ects;
        simpleGradeSum += subject.grade;
        highestGrade = highestGrade === null ? subject.grade : Math.max(highestGrade, subject.grade);
        lowestGrade = lowestGrade === null ? subject.grade : Math.min(lowestGrade, subject.grade);
      }
    } else if (subject.status === 'in_progress') {
      inProgressCount += 1;
      inProgressEcts += ects;
    } else {
      plannedCount += 1;
      plannedEcts += ects;
    }
  }

  const rawGpa = attemptedEcts > 0 ? weightedPoints / attemptedEcts : 0;
  const gpa = roundTo(rawGpa, 2);
  const simpleAverage = gradedCount > 0 ? roundTo(simpleGradeSum / gradedCount, 2) : 0;

  return {
    gpa,
    rawGpa,
    simpleAverage,
    gradedCount,
    passedCount,
    failedCount,
    inProgressCount,
    plannedCount,
    earnedEcts: roundTo(earnedEcts, 2),
    attemptedEcts: roundTo(attemptedEcts, 2),
    failedEcts: roundTo(failedEcts, 2),
    inProgressEcts: roundTo(inProgressEcts, 2),
    plannedEcts: roundTo(plannedEcts, 2),
    totalListedEcts: roundTo(totalListedEcts, 2),
    weightedPoints: roundTo(weightedPoints, 4),
    highestGrade,
    lowestGrade,
  };
}

/**
 * Computes semester-by-semester GPA along with running cumulative GPA.
 */
export function calculateSemesterSummaries(
  subjects: Subject[],
  options: Pick<AcademicSettings, 'passingGrade' | 'includeFailedInGpa' | 'maxGrade'>,
): SemesterSummary[] {
  const bySemester = new Map<number, Subject[]>();
  for (const subject of subjects) {
    const sem = Number.isFinite(subject.semester) && subject.semester > 0 ? Math.floor(subject.semester) : 1;
    const list = bySemester.get(sem) ?? [];
    list.push(subject);
    bySemester.set(sem, list);
  }

  const sortedSemesters = Array.from(bySemester.keys()).sort((a, b) => a - b);
  let cumulativePoints = 0;
  let cumulativeEcts = 0;

  return sortedSemesters.map((semester) => {
    const items = bySemester.get(semester) ?? [];
    const summary = calculateGpaSummary(items, options);
    cumulativePoints += summary.weightedPoints;
    cumulativeEcts += summary.attemptedEcts;

    const cumulativeRaw = cumulativeEcts > 0 ? cumulativePoints / cumulativeEcts : 0;
    const academicYear = items.find((s) => s.academicYear.trim())?.academicYear ?? '';

    return {
      semester,
      label: `Sem ${semester}`,
      academicYear,
      gpa: summary.gpa,
      cumulativeGpa: roundTo(cumulativeRaw, 2),
      earnedEcts: summary.earnedEcts,
      attemptedEcts: summary.attemptedEcts,
      subjectCount: items.length,
      gradedCount: summary.gradedCount,
      passedCount: summary.passedCount,
      failedCount: summary.failedCount,
    };
  });
}

/**
 * Builds grade distribution buckets from 4 (Fail) to 10 (or minGrade..10 if lower grades exist).
 */
export function calculateGradeDistribution(
  subjects: Subject[],
  passingGrade = DEFAULT_PASSING_GRADE,
  maxGrade = DEFAULT_MAX_GRADE,
): GradeDistributionBucket[] {
  const graded = subjects.filter((s) => isValidGrade(s.grade, maxGrade));
  const lowestExisting = graded.reduce(
    (min, s) => Math.min(min, Math.round(s.grade as number)),
    Math.min(4, passingGrade - 1),
  );
  const start = Math.max(1, Math.min(4, lowestExisting));

  const buckets: GradeDistributionBucket[] = [];
  for (let g = start; g <= maxGrade; g++) {
    buckets.push({
      grade: g,
      label: g < passingGrade ? `${g} (F)` : `${g}`,
      count: 0,
      ects: 0,
      isPassing: g >= passingGrade,
    });
  }

  for (const subject of graded) {
    const rounded = Math.min(maxGrade, Math.max(start, Math.round(subject.grade as number)));
    const bucket = buckets.find((b) => b.grade === rounded);
    if (bucket) {
      bucket.count += 1;
      bucket.ects = roundTo(bucket.ects + (isValidEcts(subject.ects) ? subject.ects : 0), 2);
    }
  }

  return buckets;
}

/**
 * Simulates the resulting weighted GPA if the user completes additional hypothetical courses.
 */
export function simulateFutureGpa(
  currentSummary: Pick<GpaSummary, 'weightedPoints' | 'attemptedEcts' | 'rawGpa'>,
  simulatedCourses: SimulatedCourse[],
  passingGrade = DEFAULT_PASSING_GRADE,
  includeFailedInGpa = true,
  maxGrade = DEFAULT_MAX_GRADE,
): {
  projectedGpa: number;
  projectedRawGpa: number;
  deltaGpa: number;
  addedEcts: number;
  addedEarnedEcts: number;
  addedPoints: number;
  simulatedOnlyGpa: number;
  totalEcts: number;
} {
  let addedPoints = 0;
  let addedEcts = 0;
  let addedEarnedEcts = 0;

  for (const course of simulatedCourses) {
    if (!isValidEcts(course.ects) || !isValidGrade(course.grade, maxGrade)) continue;
    const passed = course.grade + EPS >= passingGrade;
    if (passed) addedEarnedEcts += course.ects;
    if (passed || includeFailedInGpa) {
      addedPoints += course.grade * course.ects;
      addedEcts += course.ects;
    }
  }

  const totalPoints = currentSummary.weightedPoints + addedPoints;
  const totalEcts = currentSummary.attemptedEcts + addedEcts;
  const projectedRawGpa = totalEcts > 0 ? totalPoints / totalEcts : 0;
  const simulatedOnlyGpa = addedEcts > 0 ? roundTo(addedPoints / addedEcts, 2) : 0;
  const deltaGpa = projectedRawGpa - currentSummary.rawGpa;

  return {
    projectedGpa: roundTo(projectedRawGpa, 2),
    projectedRawGpa,
    deltaGpa: roundTo(deltaGpa, 2),
    addedEcts: roundTo(addedEcts, 2),
    addedEarnedEcts: roundTo(addedEarnedEcts, 2),
    addedPoints: roundTo(addedPoints, 4),
    simulatedOnlyGpa,
    totalEcts: roundTo(totalEcts, 2),
  };
}

/**
 * Solves for the minimum weighted average grade required over `futureEcts`
 * to reach `targetGpa` on a 10-point scale:
 *
 * (currentPoints + requiredAvg * futureEcts) / (currentEcts + futureEcts) = targetGpa
 * => requiredAvg = (targetGpa * (currentEcts + futureEcts) - currentPoints) / futureEcts
 */
export function calculateRequiredGradeForTarget(
  currentSummary: Pick<GpaSummary, 'weightedPoints' | 'attemptedEcts' | 'rawGpa'>,
  targetGpa: number,
  futureEcts: number,
  options: { passingGrade?: number; maxGrade?: number; minGrade?: number } = {},
): TargetGpaResult {
  const maxGrade = options.maxGrade ?? DEFAULT_MAX_GRADE;
  const passingGrade = options.passingGrade ?? DEFAULT_PASSING_GRADE;
  const minGrade = options.minGrade ?? passingGrade;

  const { weightedPoints: currentPoints, attemptedEcts: currentEcts, rawGpa: currentGpa } = currentSummary;

  if (
    !Number.isFinite(targetGpa) ||
    !Number.isFinite(futureEcts) ||
    futureEcts <= 0 ||
    targetGpa <= 0 ||
    targetGpa > maxGrade
  ) {
    return {
      status: 'invalid',
      requiredAverage: 0,
      maxPossibleGpa: roundTo(currentGpa, 2),
      minPossibleGpa: roundTo(currentGpa, 2),
      currentGpa: roundTo(currentGpa, 2),
      currentPoints,
      currentEcts,
      futureEcts: Math.max(0, futureEcts || 0),
      targetGpa: Number.isFinite(targetGpa) ? targetGpa : 0,
      message: `Enter a target GPA between 0.01 and ${maxGrade.toFixed(2)} and future ECTS greater than 0.`,
    };
  }

  const totalEcts = currentEcts + futureEcts;
  const maxPossibleGpa = (currentPoints + maxGrade * futureEcts) / totalEcts;
  const minPossibleGpa = (currentPoints + minGrade * futureEcts) / totalEcts;
  const exactRequired = (targetGpa * totalEcts - currentPoints) / futureEcts;

  if (exactRequired > maxGrade + EPS) {
    return {
      status: 'impossible_high',
      requiredAverage: roundTo(exactRequired, 2),
      maxPossibleGpa: roundTo(maxPossibleGpa, 2),
      minPossibleGpa: roundTo(minPossibleGpa, 2),
      currentGpa: roundTo(currentGpa, 2),
      currentPoints,
      currentEcts,
      futureEcts,
      targetGpa,
      message: `Not reachable with ${futureEcts} ECTS alone. Even earning straight ${maxGrade}s brings your GPA to ${maxPossibleGpa.toFixed(2)}.`,
    };
  }

  if (exactRequired <= minGrade + EPS && currentEcts > 0 && currentGpa + EPS >= targetGpa) {
    const clampedRequired = Math.max(minGrade, exactRequired);
    return {
      status: 'already_met',
      requiredAverage: roundTo(clampedRequired, 2),
      maxPossibleGpa: roundTo(maxPossibleGpa, 2),
      minPossibleGpa: roundTo(minPossibleGpa, 2),
      currentGpa: roundTo(currentGpa, 2),
      currentPoints,
      currentEcts,
      futureEcts,
      targetGpa,
      message: `You can keep your GPA at or above ${targetGpa.toFixed(2)} with an average of ${clampedRequired.toFixed(2)} across ${futureEcts} ECTS.`,
    };
  }

  if (exactRequired < minGrade - EPS) {
    return {
      status: 'already_met',
      requiredAverage: minGrade,
      maxPossibleGpa: roundTo(maxPossibleGpa, 2),
      minPossibleGpa: roundTo(minPossibleGpa, 2),
      currentGpa: roundTo(currentGpa, 2),
      currentPoints,
      currentEcts,
      futureEcts,
      targetGpa,
      message: `Even passing every credit with ${minGrade.toFixed(1)} puts your GPA at ${minPossibleGpa.toFixed(2)}, above your target.`,
    };
  }

  // Round UP slightly if rounding down would fall short of targetGpa
  const roundedUp = Math.min(maxGrade, Math.ceil((exactRequired - EPS) * 100) / 100);

  return {
    status: 'achievable',
    requiredAverage: roundTo(roundedUp, 2),
    maxPossibleGpa: roundTo(maxPossibleGpa, 2),
    minPossibleGpa: roundTo(minPossibleGpa, 2),
    currentGpa: roundTo(currentGpa, 2),
    currentPoints,
    currentEcts,
    futureEcts,
    targetGpa,
    message: `You need a weighted average of at least ${roundedUp.toFixed(2)} across ${futureEcts} ECTS to reach ${targetGpa.toFixed(2)}.`,
  };
}

/**
 * Evaluates each scholarship tier against the student's current GPA, earned ECTS,
 * and failed subject count.
 */
export function evaluateScholarships(
  summary: GpaSummary,
  tiers: ScholarshipTier[],
): ScholarshipEvaluation[] {
  return tiers.map((tier) => {
    const gpaMet = summary.gradedCount > 0 && summary.rawGpa + EPS >= tier.minGpa;
    const ectsMet = summary.earnedEcts + EPS >= tier.minEarnedEcts;
    const noFailMet = tier.allowFailedSubjects || summary.failedCount === 0;

    const gpaGap =
      summary.gradedCount === 0
        ? tier.minGpa
        : Math.max(0, roundTo(tier.minGpa - summary.rawGpa, 2));
    const ectsGap = Math.max(0, roundTo(tier.minEarnedEcts - summary.earnedEcts, 2));

    return {
      tier,
      eligible: gpaMet && ectsMet && noFailMet,
      gpaMet,
      ectsMet,
      noFailMet,
      gpaGap,
      ectsGap,
      failedCount: summary.failedCount,
    };
  });
}
