import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import type {
  AcademicSettings,
  GpaSummary,
  ScholarshipTier,
  SimulatedCourse,
  Subject,
} from '../types';
import type { Theme } from '../hooks/useTheme';
import {
  calculateRequiredGradeForTarget,
  formatGpa,
  simulateFutureGpa,
} from '../utils/gpa';
import { createId } from '../utils/id';

interface SimulatorViewProps {
  subjects: Subject[];
  summary: GpaSummary;
  settings: AcademicSettings;
  scholarships: ScholarshipTier[];
  simulatedCourses: SimulatedCourse[];
  theme: Theme;
  onSetSimulatedCourses: (courses: SimulatedCourse[]) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SimulatorView({
  subjects,
  summary,
  settings,
  scholarships,
  simulatedCourses,
  theme,
  onSetSimulatedCourses,
  onNotify,
}: SimulatorViewProps) {
  const isDark = theme === 'dark';
  const remainingDegreeEcts = Math.max(
    6,
    Math.round(settings.totalDegreeEcts - summary.earnedEcts),
  );
  const currentPlannedEcts = useMemo(
    () =>
      subjects
        .filter((s) => s.grade === null)
        .reduce((sum, s) => sum + s.ects, 0),
    [subjects],
  );

  const [targetGpaInput, setTargetGpaInput] = useState('9.00');
  const [futureEctsInput, setFutureEctsInput] = useState(
    String(currentPlannedEcts > 0 ? currentPlannedEcts : 30),
  );

  const targetResult = useMemo(() => {
    return calculateRequiredGradeForTarget(
      summary,
      Number(targetGpaInput),
      Number(futureEctsInput),
      {
        passingGrade: settings.passingGrade,
        maxGrade: settings.maxGrade,
        minGrade: settings.passingGrade,
      },
    );
  }, [summary, targetGpaInput, futureEctsInput, settings.passingGrade, settings.maxGrade]);

  const simResult = useMemo(() => {
    return simulateFutureGpa(
      summary,
      simulatedCourses,
      settings.passingGrade,
      settings.includeFailedInGpa,
      settings.maxGrade,
    );
  }, [summary, simulatedCourses, settings.passingGrade, settings.includeFailedInGpa, settings.maxGrade]);

  const chartData = useMemo(() => {
    return [
      { label: 'Current GPA', value: summary.gpa, fill: isDark ? '#64748B' : '#94A3B8' },
      {
        label: 'Simulated GPA',
        value: simResult.projectedGpa,
        fill:
          simResult.projectedGpa >= summary.gpa
            ? isDark
              ? '#2DD4BF'
              : '#0F766E'
            : isDark
              ? '#FB7185'
              : '#BE123C',
      },
      {
        label: 'Target GPA',
        value:
          Number.isFinite(Number(targetGpaInput)) && Number(targetGpaInput) <= 10 && Number(targetGpaInput) > 0
            ? Number(targetGpaInput)
            : 0,
        fill: isDark ? '#60A5FA' : '#1D4ED8',
      },
    ];
  }, [summary.gpa, simResult.projectedGpa, targetGpaInput, isDark]);

  const primaryScholarship = useMemo(() => {
    return [...scholarships].sort((a, b) => a.minGpa - b.minGpa).find((s) => s.minGpa > summary.gpa);
  }, [scholarships, summary.gpa]);

  const addSimRow = () => {
    onSetSimulatedCourses([
      ...simulatedCourses,
      {
        id: createId('sim'),
        name: `Future Subject ${simulatedCourses.length + 1}`,
        ects: 6,
        grade: 9,
      },
    ]);
  };

  const updateSimRow = (id: string, patch: Partial<SimulatedCourse>) => {
    onSetSimulatedCourses(
      simulatedCourses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );
  };

  const removeSimRow = (id: string) => {
    onSetSimulatedCourses(simulatedCourses.filter((c) => c.id !== id));
  };

  const loadUnfinishedSubjects = () => {
    const pending = subjects.filter((s) => s.grade === null);
    if (pending.length === 0) {
      onNotify('No in-progress or planned subjects to import', 'info');
      return;
    }
    onSetSimulatedCourses(
      pending.map((s) => ({
        id: createId('sim'),
        name: s.name,
        ects: s.ects,
        grade: 9,
      })),
    );
    onNotify(`Loaded ${pending.length} unfinished subject${pending.length === 1 ? '' : 's'}`, 'success');
  };

  const setAllSimGrades = (grade: number) => {
    onSetSimulatedCourses(simulatedCourses.map((c) => ({ ...c, grade })));
  };

  const statusPalette =
    targetResult.status === 'achievable'
      ? {
          bg: 'bg-[var(--accent-soft)]',
          text: 'text-[var(--accent-text)]',
          icon: Target,
          title: 'Target Achievable',
        }
      : targetResult.status === 'already_met'
        ? {
            bg: 'bg-[var(--success-soft)]',
            text: 'text-[var(--success)]',
            icon: CheckCircle2,
            title: 'Already On Track',
          }
        : {
            bg: 'bg-[var(--danger-soft)]',
            text: 'text-[var(--danger)]',
            icon: AlertTriangle,
            title: targetResult.status === 'impossible_high' ? 'Not Reachable' : 'Check Inputs',
          };

  const StatusIcon = statusPalette.icon;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Row: Target GPA Solver + Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="surface-card rounded-2xl p-5 lg:col-span-7 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Target GPA Calculator
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Find the exact minimum weighted average needed over your upcoming credits.
                </p>
              </div>
              <Target className="w-5 h-5 text-[var(--accent-text)] shrink-0" />
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="target-gpa-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  Target Weighted GPA (out of 10)
                </label>
                <input
                  id="target-gpa-input"
                  type="number"
                  min={1}
                  max={10}
                  step={0.05}
                  value={targetGpaInput}
                  onChange={(e) => setTargetGpaInput(e.target.value)}
                  className="input-field font-mono text-base tabular-nums"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[8.0, 8.5, 9.0, 9.5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTargetGpaInput(preset.toFixed(2))}
                      className={`px-2 py-0.5 text-[11px] font-mono rounded-md border transition-colors cursor-pointer ${
                        Number(targetGpaInput) === preset
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-text)] font-semibold'
                          : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {preset.toFixed(1)}
                    </button>
                  ))}
                  {primaryScholarship && (
                    <button
                      type="button"
                      onClick={() => setTargetGpaInput(primaryScholarship.minGpa.toFixed(2))}
                      className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--border-subtle)] text-[var(--warning)] hover:bg-[var(--warning-soft)] transition-colors cursor-pointer"
                    >
                      {primaryScholarship.name.split(' ')[0]} ({primaryScholarship.minGpa})
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="future-ects-input"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1"
                >
                  Future ECTS Credits
                </label>
                <input
                  id="future-ects-input"
                  type="number"
                  min={1}
                  max={240}
                  step={1}
                  value={futureEctsInput}
                  onChange={(e) => setFutureEctsInput(e.target.value)}
                  className="input-field font-mono text-base tabular-nums"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {currentPlannedEcts > 0 && (
                    <button
                      type="button"
                      onClick={() => setFutureEctsInput(String(currentPlannedEcts))}
                      className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      Unfinished ({currentPlannedEcts})
                    </button>
                  )}
                  {[18, 30, 60].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setFutureEctsInput(String(v))}
                      className="px-2 py-0.5 text-[11px] font-mono rounded-md border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {v}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setFutureEctsInput(String(remainingDegreeEcts))}
                    className="px-2 py-0.5 text-[11px] font-medium rounded-md border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Rest ({remainingDegreeEcts})
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Result Banner */}
          <div className={`mt-5 rounded-xl p-4 ${statusPalette.bg}`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <StatusIcon className={`w-5 h-5 mt-0.5 shrink-0 ${statusPalette.text}`} />
                <div>
                  <div className={`text-xs font-semibold uppercase tracking-wider ${statusPalette.text}`}>
                    {statusPalette.title}
                  </div>
                  <p className="mt-0.5 text-sm text-[var(--text-primary)] leading-snug">
                    {targetResult.message}
                  </p>
                </div>
              </div>

              {targetResult.status !== 'invalid' && (
                <div className="text-left sm:text-right shrink-0 pl-8 sm:pl-0">
                  <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    {targetResult.status === 'impossible_high' ? 'Theoretical Avg' : 'Required Avg'}
                  </div>
                  <div
                    id="required-gpa-output"
                    className={`text-3xl font-display font-bold tabular-nums leading-none mt-1 ${statusPalette.text}`}
                  >
                    {targetResult.status === 'impossible_high'
                      ? `> ${settings.maxGrade.toFixed(1)}`
                      : targetResult.requiredAverage.toFixed(2)}
                  </div>
                  {targetResult.status === 'impossible_high' && (
                    <div className="mt-1 text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                      ({targetResult.requiredAverage.toFixed(2)} needed)
                    </div>
                  )}
                </div>
              )}
            </div>

            {targetResult.status !== 'invalid' && (
              <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div>
                  <span className="text-[var(--text-muted)]">Current GPA</span>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {formatGpa(targetResult.currentGpa)} ({targetResult.currentEcts} ECTS)
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Min possible</span>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {targetResult.minPossibleGpa.toFixed(2)} (all {settings.passingGrade}s)
                  </div>
                </div>
                <div>
                  <span className="text-[var(--text-muted)]">Max possible</span>
                  <div className="font-semibold text-[var(--text-primary)]">
                    {targetResult.maxPossibleGpa.toFixed(2)} (all {settings.maxGrade}s)
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Visual Comparison */}
        <section className="surface-card rounded-2xl p-5 lg:col-span-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Projection Comparison
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Current standing vs simulated courses and target
            </p>
          </div>
          <div className="flex-1 min-h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 12, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? '#252A35' : '#E5E4DD'}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#9499A6' : '#76756F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[4, 10]}
                  ticks={[4, 5, 6, 7, 8, 9, 10]}
                  tick={{ fill: isDark ? '#9499A6' : '#76756F', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(v: unknown) => [Number(v).toFixed(2), 'GPA']}
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(24,24,27,0.04)' }}
                />
                {scholarships[0] && (
                  <ReferenceLine
                    y={scholarships[0].minGpa}
                    stroke={isDark ? '#FBBF24' : '#B45309'}
                    strokeDasharray="4 4"
                    label={{
                      value: `${scholarships[0].minGpa}`,
                      position: 'right',
                      fill: isDark ? '#FBBF24' : '#B45309',
                      fontSize: 11,
                    }}
                  />
                )}
                <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={58}>
                  {chartData.map((entry) => (
                    <Cell key={entry.label} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* What-If Course Simulator */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Future Grades Simulator
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Adjust hypothetical course grades and ECTS to see their real-time impact on your GPA.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={loadUnfinishedSubjects} className="btn-secondary text-xs py-1.5 px-3">
              <Sparkles className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              Load unfinished
            </button>
            <button
              type="button"
              onClick={() => setAllSimGrades(10)}
              className="btn-secondary text-xs py-1.5 px-2.5"
            >
              All 10s
            </button>
            <button
              type="button"
              onClick={() => onSetSimulatedCourses([])}
              className="btn-ghost text-xs py-1.5 px-2.5"
              title="Clear simulator rows"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
            <button type="button" onClick={addSimRow} className="btn-primary text-xs py-1.5 px-3">
              <Plus className="w-3.5 h-3.5" />
              Add course
            </button>
          </div>
        </div>

        {/* Live Projected Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-5 py-4 bg-[var(--bg-surface-alt)]/60 border-b border-[var(--border-subtle)]">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Projected GPA
            </div>
            <div
              id="projected-gpa-output"
              className="mt-0.5 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]"
            >
              {formatGpa(simResult.projectedGpa)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              GPA Change
            </div>
            <div
              className={`mt-0.5 text-2xl font-display font-bold tabular-nums inline-flex items-center gap-1 ${
                simResult.deltaGpa > 0
                  ? 'text-[var(--success)]'
                  : simResult.deltaGpa < 0
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--text-muted)]'
              }`}
            >
              {simResult.deltaGpa > 0 && <ArrowUp className="w-4 h-4" />}
              {simResult.deltaGpa < 0 && <ArrowDown className="w-4 h-4" />}
              {simResult.deltaGpa > 0 ? '+' : ''}
              {simResult.deltaGpa.toFixed(2)}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Simulated Term Avg
            </div>
            <div className="mt-0.5 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {simResult.addedEcts > 0 ? formatGpa(simResult.simulatedOnlyGpa) : '—'}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Total ECTS After
            </div>
            <div className="mt-0.5 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {simResult.totalEcts}
              <span className="text-xs font-normal text-[var(--text-muted)]">
                {' '}
                (+{simResult.addedEcts})
              </span>
            </div>
          </div>
        </div>

        {/* Editable Rows */}
        <div className="p-5">
          {simulatedCourses.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              Add hypothetical courses or click <strong>Load unfinished</strong> to start simulating.
            </div>
          ) : (
            <div className="space-y-3">
              {simulatedCourses.map((course) => (
                <div
                  key={course.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                >
                  <div className="md:col-span-4">
                    <input
                      type="text"
                      aria-label="Simulated course name"
                      value={course.name}
                      onChange={(e) => updateSimRow(course.id, { name: e.target.value })}
                      className="input-field"
                      placeholder="Course name"
                    />
                  </div>

                  <div className="md:col-span-2 flex items-center gap-2">
                    <input
                      type="number"
                      aria-label="Simulated course ECTS"
                      min={0.5}
                      max={30}
                      step={0.5}
                      value={course.ects}
                      onChange={(e) =>
                        updateSimRow(course.id, { ects: Math.max(0.5, Number(e.target.value) || 0) })
                      }
                      className="input-field font-mono tabular-nums"
                    />
                    <span className="text-xs text-[var(--text-muted)] shrink-0">ECTS</span>
                  </div>

                  <div className="md:col-span-5 flex items-center gap-3">
                    <input
                      type="range"
                      aria-label={`Expected grade for ${course.name}`}
                      min={4}
                      max={10}
                      step={0.5}
                      value={course.grade}
                      onChange={(e) => updateSimRow(course.id, { grade: Number(e.target.value) })}
                      className="w-full accent-[var(--accent)] cursor-pointer"
                    />
                    <span
                      className={`font-mono text-sm font-bold tabular-nums min-w-[3rem] text-center px-2 py-1 rounded-md ${
                        course.grade < settings.passingGrade
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                          : course.grade >= 9
                            ? 'bg-[var(--success-soft)] text-[var(--success)]'
                            : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      }`}
                    >
                      {course.grade.toFixed(1)}
                    </span>
                  </div>

                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSimRow(course.id)}
                      aria-label={`Remove ${course.name}`}
                      className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
