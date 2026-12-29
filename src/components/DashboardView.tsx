import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  GraduationCap,
  Plus,
  TrendingUp,
} from 'lucide-react';
import type {
  AcademicSettings,
  Assignment,
  ClassSession,
  Exam,
  GpaSummary,
  GradeDistributionBucket,
  ScholarshipEvaluation,
  SemesterSummary,
  ViewId,
} from '../types';
import type { Theme } from '../hooks/useTheme';
import { ACCENT_COLORS } from '../utils/colors';
import {
  DAYS_OF_WEEK,
  FULL_DAY_NAMES,
  formatShortDate,
  getCountdownInfo,
  getTodayDayOfWeek,
  timeToMinutes,
} from '../utils/dates';
import { formatGpa, getGradeLabel } from '../utils/gpa';

interface DashboardViewProps {
  summary: GpaSummary;
  semesterSummaries: SemesterSummary[];
  gradeDistribution: GradeDistributionBucket[];
  scholarshipEvaluations: ScholarshipEvaluation[];
  exams: Exam[];
  assignments: Assignment[];
  classes: ClassSession[];
  settings: AcademicSettings;
  theme: Theme;
  onNavigate: (view: ViewId) => void;
  onToggleAssignmentDone: (id: string) => void;
  onOpenAddSubject: () => void;
}

export function DashboardView({
  summary,
  semesterSummaries,
  gradeDistribution,
  scholarshipEvaluations,
  exams,
  assignments,
  classes,
  settings,
  theme,
  onNavigate,
  onToggleAssignmentDone,
  onOpenAddSubject,
}: DashboardViewProps) {
  const isDark = theme === 'dark';
  const gridStroke = isDark ? '#252A35' : '#E5E4DD';
  const axisColor = isDark ? '#8C93A4' : '#76756F';
  const accentStroke = isDark ? '#2DD4BF' : '#0F766E';
  const cumulativeStroke = isDark ? '#60A5FA' : '#1D4ED8';

  const gradedSemesters = useMemo(
    () => semesterSummaries.filter((s) => s.gradedCount > 0),
    [semesterSummaries],
  );

  const latestDelta = useMemo(() => {
    if (gradedSemesters.length < 2) return null;
    const prev = gradedSemesters[gradedSemesters.length - 2].gpa;
    const curr = gradedSemesters[gradedSemesters.length - 1].gpa;
    return Number((curr - prev).toFixed(2));
  }, [gradedSemesters]);

  const ectsProgress =
    settings.totalDegreeEcts > 0
      ? Math.min(100, Math.round((summary.earnedEcts / settings.totalDegreeEcts) * 100))
      : 0;

  const eligibleScholarships = scholarshipEvaluations.filter((e) => e.eligible).length;

  const upcomingExams = useMemo(() => {
    return [...exams]
      .map((exam) => ({ exam, info: getCountdownInfo(exam.date, exam.time) }))
      .filter((x) => !x.info.isPast)
      .sort((a, b) => a.exam.date.localeCompare(b.exam.date) || a.exam.time.localeCompare(b.exam.time))
      .slice(0, 4);
  }, [exams]);

  const openAssignments = useMemo(() => {
    const priorityRank = { urgent: 0, high: 1, medium: 2, low: 3 };
    return [...assignments]
      .filter((a) => a.status !== 'done')
      .sort((a, b) => {
        if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        return priorityRank[a.priority] - priorityRank[b.priority];
      });
  }, [assignments]);

  const completedAssignmentsCount = assignments.filter((a) => a.status === 'done').length;

  const { dayLabel, dayClasses, isTodaySchedule } = useMemo(() => {
    const today = getTodayDayOfWeek();
    if (today) {
      const todays = classes
        .filter((c) => c.day === today)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
      if (todays.length > 0) {
        return { dayLabel: `Today (${FULL_DAY_NAMES[today]})`, dayClasses: todays, isTodaySchedule: true };
      }
    }
    const firstDay = DAYS_OF_WEEK.find((d) => classes.some((c) => c.day === d)) ?? 'Mon';
    const fallback = classes
      .filter((c) => c.day === firstDay)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
    return {
      dayLabel: `Next up (${FULL_DAY_NAMES[firstDay]})`,
      dayClasses: fallback,
      isTodaySchedule: false,
    };
  }, [classes]);

  const firstName = (settings.studentName || 'Student').trim().split(' ')[0];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
            {settings.university ? ` · ${settings.university}` : ''}
          </p>
          <h2 className="mt-1 text-2xl sm:text-[26px] font-bold tracking-tight text-[var(--text-primary)]">
            Welcome back, {firstName}
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => onNavigate('simulator')} className="btn-secondary">
            <TrendingUp className="w-4 h-4" />
            Simulate GPA
          </button>
          <button type="button" onClick={onOpenAddSubject} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">Weighted GPA</span>
            <GraduationCap className="w-4 h-4 text-[var(--accent-text)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {summary.gradedCount > 0 ? formatGpa(summary.gpa) : '—'}
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">/ 10.00</span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">
              {summary.gradedCount > 0
                ? getGradeLabel(summary.gpa, settings.passingGrade)
                : 'No grades yet'}
            </span>
            {latestDelta !== null && (
              <span
                className={`font-semibold tabular-nums ${
                  latestDelta >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                }`}
              >
                {latestDelta >= 0 ? `+${latestDelta.toFixed(2)}` : latestDelta.toFixed(2)} vs prev sem
              </span>
            )}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">ECTS Progress</span>
            <span className="text-xs font-mono font-semibold tabular-nums text-[var(--accent-text)]">
              {ectsProgress}%
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {summary.earnedEcts}
            </span>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              / {settings.totalDegreeEcts} ECTS
            </span>
          </div>
          <div className="mt-3">
            <div className="h-2 w-full rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
                style={{ width: `${ectsProgress}%` }}
              />
            </div>
            <div className="mt-1.5 text-xs text-[var(--text-muted)] tabular-nums">
              {summary.inProgressEcts} in progress · {Math.max(0, settings.totalDegreeEcts - summary.earnedEcts)} remaining
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('scholarships')}
          className="surface-card rounded-2xl p-5 flex flex-col justify-between text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">Scholarships</span>
            <Award className="w-4 h-4 text-[var(--warning)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {eligibleScholarships}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              of {scholarshipEvaluations.length} eligible
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>View requirements</span>
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </div>
        </button>

        <div className="surface-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)]">Open Workload</span>
            <CalendarDays className="w-4 h-4 text-[var(--info)]" />
          </div>
          <div className="mt-3 flex items-baseline gap-3">
            <div>
              <span className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)]">
                {upcomingExams.length}
              </span>
              <span className="ml-1 text-xs text-[var(--text-muted)]">exams</span>
            </div>
            <span className="text-[var(--border-strong)]">/</span>
            <div>
              <span className="text-3xl font-display font-bold tabular-nums text-[var(--text-primary)]">
                {openAssignments.length}
              </span>
              <span className="ml-1 text-xs text-[var(--text-muted)]">tasks</span>
            </div>
          </div>
          <div className="mt-2.5 text-xs text-[var(--text-muted)] tabular-nums">
            {completedAssignmentsCount} assignment{completedAssignmentsCount === 1 ? '' : 's'} completed
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="surface-card rounded-2xl p-5 lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                GPA Trend by Semester
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Semester weighted average compared with cumulative GPA
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accentStroke }} />
                Semester
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cumulativeStroke }} />
                Cumulative
              </span>
            </div>
          </div>

          {gradedSemesters.length === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-[var(--text-muted)]">
              Add graded subjects to visualize your semester GPA trend.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={gradedSemesters} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="semGpaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={accentStroke} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={accentStroke} stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[4, 10]}
                    ticks={[4, 5, 6, 7, 8, 9, 10]}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      Number(value).toFixed(2),
                      name === 'gpa' ? 'Semester GPA' : 'Cumulative GPA',
                    ]}
                    labelStyle={{ color: isDark ? '#F2F3F5' : '#18181B', fontWeight: 600, marginBottom: 4 }}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="gpa"
                    stroke={accentStroke}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#semGpaFill)"
                    dot={{ r: 4, fill: accentStroke, strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="cumulativeGpa"
                    stroke={cumulativeStroke}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    fillOpacity={0}
                    dot={{ r: 3, fill: cumulativeStroke, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Grade Distribution</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Subjects across the 10-point grading scale ({summary.passedCount} passed
              {summary.failedCount > 0 ? `, ${summary.failedCount} failed` : ''})
            </p>
          </div>

          {summary.passedCount + summary.failedCount === 0 ? (
            <div className="h-[240px] flex items-center justify-center text-sm text-[var(--text-muted)]">
              No graded courses yet.
            </div>
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeDistribution} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value: unknown, _name: unknown, item: { payload?: GradeDistributionBucket }) => [
                      `${value} subject${value === 1 ? '' : 's'} (${item.payload?.ects ?? 0} ECTS)`,
                      'Count',
                    ]}
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(24,24,27,0.04)' }}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {gradeDistribution.map((entry) => {
                      let fill = accentStroke;
                      if (!entry.isPassing) fill = isDark ? '#FB7185' : '#BE123C';
                      else if (entry.grade >= 9) fill = isDark ? '#34D399' : '#047857';
                      else if (entry.grade <= 6) fill = isDark ? '#FBBF24' : '#B45309';
                      return <Cell key={`cell-${entry.grade}`} fill={fill} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Upcoming Exams */}
        <div className="surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Upcoming Exams</h3>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              Calendar <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {upcomingExams.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              No upcoming exams scheduled.
            </p>
          ) : (
            <div className="space-y-2.5 flex-1">
              {upcomingExams.map(({ exam, info }) => {
                const palette = ACCENT_COLORS[exam.color] ?? ACCENT_COLORS.teal;
                return (
                  <div
                    key={exam.id}
                    className="flex items-start justify-between gap-3 p-2.5 rounded-xl bg-[var(--bg-surface-alt)]/60"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {exam.subjectName}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">
                          {formatShortDate(exam.date)} · {exam.time} · {exam.room}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                        info.daysLeft <= 3
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                          : info.isSoon
                            ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {info.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Due Assignments */}
        <div className="surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Due Assignments</h3>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-medium text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {openAssignments.length === 0 ? (
            <div className="py-6 text-center text-sm text-[var(--text-muted)] flex flex-col items-center gap-1.5">
              <CheckCircle2 className="w-5 h-5 text-[var(--success)]" />
              All caught up!
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {openAssignments.slice(0, 4).map((task) => {
                const info = getCountdownInfo(task.dueDate, task.dueTime);
                const priorityStyle =
                  task.priority === 'urgent'
                    ? 'text-[var(--danger)] bg-[var(--danger-soft)]'
                    : task.priority === 'high'
                      ? 'text-[var(--warning)] bg-[var(--warning-soft)]'
                      : 'text-[var(--text-secondary)] bg-[var(--bg-surface)]';
                return (
                  <div
                    key={task.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--bg-surface-alt)]/60"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleAssignmentDone(task.id)}
                      aria-label={`Mark ${task.title} as done`}
                      className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--success)] transition-colors cursor-pointer shrink-0"
                    >
                      <Circle className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)] min-w-0">
                        <span className="truncate">{task.subjectName}</span>
                        <span className="shrink-0">·</span>
                        <span className={`whitespace-nowrap shrink-0 ${info.isPast ? 'text-[var(--danger)] font-medium' : ''}`}>
                          {info.isPast ? 'Overdue' : info.label}
                        </span>
                      </div>
                    </div>
                    <span className={`shrink-0 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${priorityStyle}`}>
                      {task.priority}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Today's Classes */}
        <div className="surface-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3.5">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">{dayLabel}</h3>
            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-xs font-medium text-[var(--accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              Timetable <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {dayClasses.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              No classes scheduled yet.
            </p>
          ) : (
            <div className="space-y-2.5 flex-1">
              {dayClasses.map((cls) => {
                const palette = ACCENT_COLORS[cls.color] ?? ACCENT_COLORS.teal;
                return (
                  <div
                    key={cls.id}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border ${palette.border} ${palette.softBg}`}
                  >
                    <div className="text-right font-mono text-[11px] tabular-nums text-[var(--text-secondary)] shrink-0 w-12">
                      <div className="font-semibold text-[var(--text-primary)]">{cls.startTime}</div>
                      <div>{cls.endTime}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {cls.subjectName}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate flex items-center gap-1.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{cls.type}</span>
                        <span>·</span>
                        <span>{cls.room}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!isTodaySchedule && (
                <p className="text-[11px] text-[var(--text-muted)] pt-1">
                  No classes scheduled today — showing your next class day.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
