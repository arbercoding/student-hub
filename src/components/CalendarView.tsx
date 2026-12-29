import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AccentColor, Exam, Subject } from '../types';
import { ACCENT_COLORS, ACCENT_COLOR_LIST } from '../utils/colors';
import {
  buildMonthGrid,
  formatFullDate,
  getCountdownInfo,
  toDateKey,
} from '../utils/dates';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface CalendarViewProps {
  exams: Exam[];
  subjects: Subject[];
  onAddExam: (exam: Omit<Exam, 'id'>) => void;
  onUpdateExam: (id: string, patch: Partial<Omit<Exam, 'id'>>) => void;
  onDeleteExam: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

interface ExamFormState {
  subjectName: string;
  subjectCode: string;
  date: string;
  time: string;
  room: string;
  type: Exam['type'];
  color: AccentColor;
  notes: string;
}

const EXAM_TYPES: Exam['type'][] = ['Midterm', 'Final', 'Quiz', 'Oral', 'Project Defense'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarView({
  exams,
  subjects,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
  onNotify,
}: CalendarViewProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [cursorYear, setCursorYear] = useState(today.getFullYear());
  const [cursorMonth, setCursorMonth] = useState(today.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<ExamFormState>({
    subjectName: '',
    subjectCode: '',
    date: todayKey,
    time: '09:30',
    room: '',
    type: 'Midterm',
    color: 'teal',
    notes: '',
  });

  const gridCells = useMemo(
    () => buildMonthGrid(cursorYear, cursorMonth),
    [cursorYear, cursorMonth],
  );

  const examsByDate = useMemo(() => {
    const map = new Map<string, Exam[]>();
    for (const exam of exams) {
      const list = map.get(exam.date) ?? [];
      list.push(exam);
      map.set(exam.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [exams]);

  const sortedExams = useMemo(() => {
    return [...exams]
      .map((exam) => ({ exam, info: getCountdownInfo(exam.date, exam.time) }))
      .filter(({ exam, info }) => {
        if (selectedDateKey) return exam.date === selectedDateKey;
        return showPast ? true : !info.isPast;
      })
      .sort((a, b) => a.exam.date.localeCompare(b.exam.date) || a.exam.time.localeCompare(b.exam.time));
  }, [exams, selectedDateKey, showPast]);

  const nextExam = useMemo(() => {
    return [...exams]
      .map((exam) => ({ exam, info: getCountdownInfo(exam.date, exam.time) }))
      .filter((x) => !x.info.isPast)
      .sort((a, b) => a.exam.date.localeCompare(b.exam.date) || a.exam.time.localeCompare(b.exam.time))[0];
  }, [exams]);

  const monthLabel = new Date(cursorYear, cursorMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const goPrevMonth = () => {
    if (cursorMonth === 0) {
      setCursorYear((y) => y - 1);
      setCursorMonth(11);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (cursorMonth === 11) {
      setCursorYear((y) => y + 1);
      setCursorMonth(0);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setForm({
      subjectName: '',
      subjectCode: '',
      date: presetDate || selectedDateKey || todayKey,
      time: '09:30',
      room: '',
      type: 'Midterm',
      color: 'teal',
      notes: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (exam: Exam) => {
    setEditing(exam);
    setForm({
      subjectName: exam.subjectName,
      subjectCode: exam.subjectCode ?? '',
      date: exam.date,
      time: exam.time,
      room: exam.room,
      type: exam.type,
      color: exam.color,
      notes: exam.notes ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subjectName = form.subjectName.trim();
    if (!subjectName) {
      setFormError('Subject name is required.');
      return;
    }
    if (!form.date) {
      setFormError('Exam date is required.');
      return;
    }

    const payload: Omit<Exam, 'id'> = {
      subjectName,
      subjectCode: form.subjectCode.trim().toUpperCase() || undefined,
      date: form.date,
      time: form.time || '09:00',
      room: form.room.trim() || 'TBA',
      type: form.type,
      color: form.color,
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      onUpdateExam(editing.id, payload);
      onNotify(`Updated exam for "${subjectName}"`, 'success');
    } else {
      onAddExam(payload);
      onNotify(`Scheduled "${subjectName}" exam`, 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Next Exam Countdown Strip */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {nextExam ? (
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-14 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex flex-col items-center justify-center shrink-0">
              <span className="text-xl font-display font-bold leading-none tabular-nums">
                {nextExam.info.daysLeft === 0 ? '!' : nextExam.info.daysLeft}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider mt-0.5">
                {nextExam.info.daysLeft === 0
                  ? 'Today'
                  : nextExam.info.daysLeft === 1
                    ? 'Day'
                    : 'Days'}
              </span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Next Exam · {nextExam.exam.type}
              </div>
              <div className="text-lg font-display font-bold text-[var(--text-primary)] truncate">
                {nextExam.exam.subjectName}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">
                {formatFullDate(nextExam.exam.date)} at {nextExam.exam.time} · {nextExam.exam.room}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-[var(--text-muted)]">
            No upcoming exams on your calendar. Add one to start counting down.
          </div>
        )}

        <button id="add-exam-btn" type="button" onClick={() => openCreate()} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          Add Exam
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Calendar Grid */}
        <section className="surface-card rounded-2xl p-4 sm:p-5 xl:col-span-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCursorYear(today.getFullYear());
                  setCursorMonth(today.getMonth());
                  setSelectedDateKey(null);
                }}
                className="btn-ghost text-xs py-1 px-2.5"
              >
                Today
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="btn-secondary p-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="btn-secondary p-1.5"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {gridCells.map((cell) => {
              const dayExams = examsByDate.get(cell.key) ?? [];
              const isToday = cell.key === todayKey;
              const isSelected = cell.key === selectedDateKey;
              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() =>
                    setSelectedDateKey((prev) => (prev === cell.key ? null : cell.key))
                  }
                  className={`min-h-[68px] sm:min-h-[78px] rounded-xl p-1.5 text-left flex flex-col border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : isToday
                        ? 'border-[var(--border-strong)] bg-[var(--bg-surface-alt)]'
                        : 'border-transparent hover:bg-[var(--bg-hover)]'
                  } ${cell.inMonth ? '' : 'opacity-40'}`}
                >
                  <span
                    className={`w-6 h-6 inline-flex items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                      isToday
                        ? 'bg-[var(--accent)] text-white dark:text-[#062825] font-bold'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  <div className="mt-1 space-y-0.5 overflow-hidden">
                    {dayExams.slice(0, 2).map((exam) => {
                      const palette = ACCENT_COLORS[exam.color] ?? ACCENT_COLORS.teal;
                      return (
                        <div
                          key={exam.id}
                          className={`hidden sm:flex items-center gap-1 text-[10px] font-medium px-1 py-0.5 rounded truncate ${palette.softBg} ${palette.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${palette.dot}`} />
                          <span className="truncate">{exam.subjectCode || exam.subjectName}</span>
                        </div>
                      );
                    })}
                    {dayExams.length > 0 && (
                      <div className="flex sm:hidden items-center gap-1 px-0.5 pt-0.5">
                        {dayExams.slice(0, 3).map((exam) => {
                          const palette = ACCENT_COLORS[exam.color] ?? ACCENT_COLORS.teal;
                          return (
                            <span
                              key={exam.id}
                              className={`w-1.5 h-1.5 rounded-full ${palette.dot}`}
                            />
                          );
                        })}
                      </div>
                    )}
                    {dayExams.length > 2 && (
                      <div className="hidden sm:block text-[10px] text-[var(--text-muted)] pl-1">
                        +{dayExams.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Exam Countdown List */}
        <section className="xl:col-span-5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {selectedDateKey ? `Exams on ${formatFullDate(selectedDateKey)}` : 'Exam Countdowns'}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {selectedDateKey ? (
                <>
                  <button
                    type="button"
                    onClick={() => openCreate(selectedDateKey)}
                    className="text-xs font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    + Add here
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDateKey(null)}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Show all
                  </button>
                </>
              ) : (
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPast}
                    onChange={(e) => setShowPast(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[var(--accent)] rounded"
                  />
                  Include past
                </label>
              )}
            </div>
          </div>

          {sortedExams.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={selectedDateKey ? 'No exams on this date' : 'No upcoming exams'}
              description="Click Add Exam to schedule midterms, finals, quizzes, or project defenses."
              actionLabel="Add Exam"
              onAction={() => openCreate(selectedDateKey || undefined)}
            />
          ) : (
            <div className="space-y-3">
              {sortedExams.map(({ exam, info }) => {
                const palette = ACCENT_COLORS[exam.color] ?? ACCENT_COLORS.teal;
                return (
                  <article key={exam.id} className="surface-card rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${palette.dot}`} />
                          <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {exam.subjectName}
                          </h4>
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${palette.softBg} ${palette.text}`}>
                            {exam.type}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {formatFullDate(exam.date)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {exam.time}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                            {exam.room}
                          </span>
                        </div>
                        {exam.notes && (
                          <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">
                            {exam.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                            info.isPast
                              ? 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]'
                              : info.daysLeft <= 3
                                ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                                : info.isSoon
                                  ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                  : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          {info.label}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => openEdit(exam)}
                            aria-label={`Edit ${exam.subjectName} exam`}
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(exam)}
                            aria-label={`Delete ${exam.subjectName} exam`}
                            className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Add/Edit Exam Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Exam' : 'Schedule Exam'}
        description="Track exam date, time, hall/room, and preparation notes."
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
                type="text"
                list="exam-subjects-list"
                value={form.subjectName}
                onChange={(e) => {
                  const val = e.target.value;
                  const match = subjects.find((s) => s.name === val);
                  setForm((f) => ({
                    ...f,
                    subjectName: val,
                    subjectCode: match ? match.code : f.subjectCode,
                  }));
                }}
                className="input-field"
                placeholder="e.g., Computer Networks"
                autoFocus
              />
              <datalist id="exam-subjects-list">
                {subjects.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Code
              </label>
              <input
                type="text"
                value={form.subjectCode}
                onChange={(e) => setForm((f) => ({ ...f, subjectCode: e.target.value }))}
                className="input-field font-mono uppercase"
                placeholder="CS202"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Date *
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Time
              </label>
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as Exam['type'] }))}
                className="input-field"
              >
                {EXAM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Room / Location
              </label>
              <input
                type="text"
                value={form.room}
                onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))}
                className="input-field"
                placeholder="Hall B-204"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Color
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {ACCENT_COLOR_LIST.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, color: c }))}
                    aria-label={ACCENT_COLORS[c].label}
                    className={`w-6 h-6 rounded-full ${ACCENT_COLORS[c].dot} transition-transform cursor-pointer ${
                      form.color === c ? 'ring-2 ring-offset-2 ring-[var(--text-primary)] scale-110' : 'opacity-70 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Topics / Notes
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="input-field resize-none"
              placeholder="Chapters covered, allowed materials, etc."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save changes' : 'Schedule exam'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteExam(deleteTarget.id);
            onNotify(`Removed "${deleteTarget.subjectName}" exam`, 'info');
          }
        }}
        title="Delete exam?"
        message={`Remove the "${deleteTarget?.subjectName ?? ''}" exam from your calendar?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
