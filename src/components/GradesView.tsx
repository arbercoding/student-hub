import { useMemo, useState } from 'react';
import {
  Download,
  GraduationCap,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  AcademicSettings,
  GpaSummary,
  SemesterSummary,
  Subject,
  SubjectStatus,
} from '../types';
import { formatGpa, getGradeLabel } from '../utils/gpa';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface GradesViewProps {
  subjects: Subject[];
  summary: GpaSummary;
  semesterSummaries: SemesterSummary[];
  settings: AcademicSettings;
  openAddTrigger?: number;
  onAddSubject: (subject: Omit<Subject, 'id'>) => void;
  onUpdateSubject: (id: string, patch: Partial<Omit<Subject, 'id'>>) => void;
  onDeleteSubject: (id: string) => void;
  onToggleIncludeFailed: (include: boolean) => void;
  onExportCsv: () => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

interface SubjectFormState {
  code: string;
  name: string;
  semester: string;
  academicYear: string;
  ects: string;
  grade: string;
  status: SubjectStatus;
  notes: string;
}

const DEFAULT_FORM: SubjectFormState = {
  code: '',
  name: '',
  semester: '4',
  academicYear: '2025/2026',
  ects: '6',
  grade: '',
  status: 'completed',
  notes: '',
};

export function GradesView({
  subjects,
  summary,
  semesterSummaries,
  settings,
  openAddTrigger,
  onAddSubject,
  onUpdateSubject,
  onDeleteSubject,
  onToggleIncludeFailed,
  onExportCsv,
  onNotify,
}: GradesViewProps) {
  const [search, setSearch] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'semester' | 'name' | 'grade_desc' | 'ects_desc'>('semester');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState<SubjectFormState>(DEFAULT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Subject | null>(null);
  const [lastTrigger, setLastTrigger] = useState(openAddTrigger ?? 0);

  const openCreateModal = () => {
    setEditing(null);
    const maxSem = subjects.reduce((m, s) => Math.max(m, s.semester), 1);
    const latestYear = subjects.find((s) => s.semester === maxSem)?.academicYear || '2025/2026';
    setForm({
      ...DEFAULT_FORM,
      semester: String(maxSem),
      academicYear: latestYear,
    });
    setFormError(null);
    setModalOpen(true);
  };

  if (openAddTrigger && openAddTrigger !== lastTrigger) {
    setLastTrigger(openAddTrigger);
    setEditing(null);
    const maxSem = subjects.reduce((m, s) => Math.max(m, s.semester), 1);
    const latestYear = subjects.find((s) => s.semester === maxSem)?.academicYear || '2025/2026';
    setForm({
      ...DEFAULT_FORM,
      semester: String(maxSem),
      academicYear: latestYear,
    });
    setFormError(null);
    setModalOpen(true);
  }

  const openEditModal = (subject: Subject) => {
    setEditing(subject);
    setForm({
      code: subject.code,
      name: subject.name,
      semester: String(subject.semester),
      academicYear: subject.academicYear,
      ects: String(subject.ects),
      grade: subject.grade !== null ? String(subject.grade) : '',
      status: subject.status,
      notes: subject.notes ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError('Subject name is required.');
      return;
    }
    const ects = Number(form.ects);
    if (!Number.isFinite(ects) || ects <= 0 || ects > 60) {
      setFormError('ECTS credits must be between 0.5 and 60.');
      return;
    }
    const semester = Math.max(1, Math.min(16, Math.round(Number(form.semester) || 1)));

    let grade: number | null = null;
    if (form.grade.trim() !== '') {
      const parsed = Number(form.grade);
      if (!Number.isFinite(parsed) || parsed < 1 || parsed > settings.maxGrade) {
        setFormError(`Grade must be between 1 and ${settings.maxGrade} (or leave blank if ungraded).`);
        return;
      }
      grade = Number(parsed.toFixed(2));
    }

    const status: SubjectStatus = grade !== null ? 'completed' : form.status === 'completed' ? 'in_progress' : form.status;

    const payload: Omit<Subject, 'id'> = {
      code: form.code.trim().toUpperCase() || name.slice(0, 4).toUpperCase(),
      name,
      semester,
      academicYear: form.academicYear.trim() || '2025/2026',
      ects,
      grade,
      status,
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      onUpdateSubject(editing.id, payload);
      onNotify(`Updated "${name}"`, 'success');
    } else {
      onAddSubject(payload);
      onNotify(`Added "${name}"`, 'success');
    }
    setModalOpen(false);
  };

  const semesterOptions = useMemo(() => {
    return Array.from(new Set(subjects.map((s) => s.semester))).sort((a, b) => a - b);
  }, [subjects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return subjects
      .filter((s) => {
        if (semesterFilter !== 'all' && s.semester !== Number(semesterFilter)) return false;
        if (statusFilter === 'passed' && !(s.grade !== null && s.grade >= settings.passingGrade)) return false;
        if (statusFilter === 'failed' && !(s.grade !== null && s.grade < settings.passingGrade)) return false;
        if (statusFilter === 'in_progress' && s.status !== 'in_progress') return false;
        if (statusFilter === 'planned' && s.status !== 'planned') return false;
        if (q && !`${s.name} ${s.code} ${s.academicYear} ${s.notes ?? ''}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'grade_desc') return (b.grade ?? -1) - (a.grade ?? -1);
        if (sortBy === 'ects_desc') return b.ects - a.ects;
        if (a.semester !== b.semester) return b.semester - a.semester;
        return a.name.localeCompare(b.name);
      });
  }, [subjects, search, semesterFilter, statusFilter, sortBy, settings.passingGrade]);

  const groupedBySemester = useMemo(() => {
    if (sortBy !== 'semester') return null;
    const map = new Map<number, Subject[]>();
    for (const s of filtered) {
      const arr = map.get(s.semester) ?? [];
      arr.push(s);
      map.set(s.semester, arr);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filtered, sortBy]);

  const getGradePillClass = (grade: number | null) => {
    if (grade === null) return 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]';
    if (grade < settings.passingGrade) return 'bg-[var(--danger-soft)] text-[var(--danger)]';
    if (grade >= 9) return 'bg-[var(--success-soft)] text-[var(--success)]';
    if (grade >= 7.5) return 'bg-[var(--accent-soft)] text-[var(--accent-text)]';
    return 'bg-[var(--warning-soft)] text-[var(--warning)]';
  };

  const renderRows = (list: Subject[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[var(--border-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <th className="py-2.5 pl-4 pr-3">Code</th>
            <th className="py-2.5 px-3">Subject</th>
            <th className="py-2.5 px-3 hidden md:table-cell">Sem</th>
            <th className="py-2.5 px-3 text-right">ECTS</th>
            <th className="py-2.5 px-3 text-right">Grade</th>
            <th className="py-2.5 px-3 hidden sm:table-cell">Status</th>
            <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-subtle)]">
          {list.map((subject) => {
            const isFailed = subject.grade !== null && subject.grade < settings.passingGrade;
            return (
              <tr
                key={subject.id}
                className="hover:bg-[var(--bg-hover)]/60 transition-colors group"
              >
                <td className="py-3 pl-4 pr-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                  {subject.code}
                </td>
                <td className="py-3 px-3 min-w-[180px]">
                  <div className="text-sm font-medium text-[var(--text-primary)]">{subject.name}</div>
                  {subject.notes && (
                    <div className="text-xs text-[var(--text-muted)] truncate max-w-xs">
                      {subject.notes}
                    </div>
                  )}
                </td>
                <td className="py-3 px-3 hidden md:table-cell text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  Sem {subject.semester}
                </td>
                <td className="py-3 px-3 text-right font-mono text-sm tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                  {subject.ects}
                </td>
                <td className="py-3 px-3 text-right whitespace-nowrap">
                  <span
                    className={`inline-flex items-center justify-center min-w-[3.1rem] px-2 py-0.5 rounded-md font-mono text-xs font-semibold tabular-nums ${getGradePillClass(
                      subject.grade,
                    )}`}
                  >
                    {subject.grade !== null ? subject.grade.toFixed(1) : '—'}
                  </span>
                </td>
                <td className="py-3 px-3 hidden sm:table-cell whitespace-nowrap">
                  <span className="text-xs text-[var(--text-secondary)]">
                    {subject.grade !== null
                      ? isFailed
                        ? 'Failed'
                        : getGradeLabel(subject.grade, settings.passingGrade)
                      : subject.status === 'in_progress'
                        ? 'In Progress'
                        : 'Planned'}
                  </span>
                </td>
                <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(subject)}
                      aria-label={`Edit ${subject.name}`}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(subject)}
                      aria-label={`Delete ${subject.name}`}
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Compact Summary Strip */}
      <div className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Weighted GPA (10-pt)</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {summary.gradedCount > 0 ? formatGpa(summary.gpa) : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Simple Average</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {summary.gradedCount > 0 ? formatGpa(summary.simpleAverage) : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Earned / Attempted ECTS</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {summary.earnedEcts}
              <span className="text-sm font-normal text-[var(--text-muted)]">
                {' '}
                / {summary.attemptedEcts}
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Subjects Breakdown</div>
            <div className="mt-1 text-sm font-medium text-[var(--text-primary)] tabular-nums">
              {summary.passedCount} passed
              {summary.failedCount > 0 && (
                <span className="text-[var(--danger)]"> · {summary.failedCount} failed</span>
              )}
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {summary.inProgressCount} in progress · {summary.plannedCount} planned
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            Formula: Σ(grade × ECTS) ÷ Σ(ECTS) = {summary.weightedPoints.toFixed(1)} ÷{' '}
            {summary.attemptedEcts} = <strong className="text-[var(--text-primary)]">{summary.gradedCount > 0 ? formatGpa(summary.gpa) : '0.00'}</strong>
          </span>
          <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={settings.includeFailedInGpa}
              onChange={(e) => onToggleIncludeFailed(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent)] rounded"
            />
            <span>Include failed grades (&lt; {settings.passingGrade}) in GPA</span>
          </label>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="grades-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subject or code…"
              className="input-field pl-9"
            />
          </div>

          <select
            aria-label="Filter by semester"
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="all">All semesters</option>
            {semesterOptions.map((sem) => (
              <option key={sem} value={String(sem)}>
                Semester {sem}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="all">All statuses</option>
            <option value="passed">Passed</option>
            <option value="failed">Failed</option>
            <option value="in_progress">In Progress</option>
            <option value="planned">Planned</option>
          </select>

          <select
            aria-label="Sort subjects"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="input-field w-auto min-w-[135px]"
          >
            <option value="semester">Group by semester</option>
            <option value="grade_desc">Highest grade</option>
            <option value="ects_desc">Most ECTS</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={onExportCsv} className="btn-secondary">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button id="add-subject-btn" type="button" onClick={openCreateModal} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Subject
          </button>
        </div>
      </div>

      {/* Subject List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={subjects.length === 0 ? 'No subjects added yet' : 'No matching subjects'}
          description={
            subjects.length === 0
              ? 'Start building your transcript by adding subjects, grades, and ECTS credits.'
              : 'Try adjusting your search or filter selections.'
          }
          actionLabel={subjects.length === 0 ? 'Add your first subject' : undefined}
          onAction={subjects.length === 0 ? openCreateModal : undefined}
        />
      ) : groupedBySemester ? (
        <div className="space-y-4">
          {groupedBySemester.map(([sem, items]) => {
            const semStats = semesterSummaries.find((s) => s.semester === sem);
            const totalSemEcts = items.reduce((acc, s) => acc + s.ects, 0);
            return (
              <section key={sem} className="surface-card rounded-2xl overflow-hidden">
                <div className="px-4 py-3 bg-[var(--bg-surface-alt)]/70 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      Semester {sem}
                    </h3>
                    {semStats?.academicYear && (
                      <span className="text-xs text-[var(--text-muted)]">{semStats.academicYear}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs tabular-nums text-[var(--text-secondary)]">
                    <span>
                      {items.length} subject{items.length === 1 ? '' : 's'} · {totalSemEcts} ECTS
                    </span>
                    {semStats && semStats.gradedCount > 0 && (
                      <span className="font-semibold text-[var(--accent-text)]">
                        GPA {formatGpa(semStats.gpa)}
                      </span>
                    )}
                  </div>
                </div>
                {renderRows(items)}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="surface-card rounded-2xl overflow-hidden">{renderRows(filtered)}</div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject' : 'Add Subject'}
        description="Grades use the 10-point ECTS scale. Leave grade blank for in-progress or planned courses."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Subject Name *
              </label>
              <input
                id="subject-name-input"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="input-field"
                placeholder="e.g., Operating Systems"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Course Code
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                className="input-field font-mono uppercase"
                placeholder="CS205"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Semester *
              </label>
              <input
                type="number"
                min={1}
                max={16}
                value={form.semester}
                onChange={(e) => setForm((f) => ({ ...f, semester: e.target.value }))}
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                ECTS *
              </label>
              <input
                id="subject-ects-input"
                type="number"
                min={0.5}
                max={60}
                step={0.5}
                value={form.ects}
                onChange={(e) => setForm((f) => ({ ...f, ects: e.target.value }))}
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Grade (1–10)
              </label>
              <input
                id="subject-grade-input"
                type="number"
                min={1}
                max={settings.maxGrade}
                step={0.25}
                value={form.grade}
                onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
                className="input-field tabular-nums"
                placeholder="Optional"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Status
              </label>
              <select
                value={form.grade.trim() !== '' ? 'completed' : form.status}
                disabled={form.grade.trim() !== ''}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as SubjectStatus }))}
                className="input-field disabled:opacity-60"
              >
                <option value="completed">Completed</option>
                <option value="in_progress">In Progress</option>
                <option value="planned">Planned</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Academic Year
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={(e) => setForm((f) => ({ ...f, academicYear: e.target.value }))}
                className="input-field"
                placeholder="2025/2026"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Notes
              </label>
              <input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="input-field"
                placeholder="Optional note or retake info"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button id="save-subject-btn" type="submit" className="btn-primary">
              {editing ? 'Save changes' : 'Add subject'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteSubject(deleteTarget.id);
            onNotify(`Deleted "${deleteTarget.name}"`, 'info');
          }
        }}
        title="Delete subject?"
        message={`Are you sure you want to remove "${deleteTarget?.name ?? ''}" from your transcript? Your GPA will recalculate immediately.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
