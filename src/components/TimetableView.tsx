import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Pencil, Plus, Trash2, User } from 'lucide-react';
import type { AccentColor, ClassSession, ClassType, DayOfWeek, Subject } from '../types';
import { ACCENT_COLORS, ACCENT_COLOR_LIST } from '../utils/colors';
import {
  DAYS_OF_WEEK,
  FULL_DAY_NAMES,
  getTodayDayOfWeek,
  timeToMinutes,
} from '../utils/dates';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface TimetableViewProps {
  classes: ClassSession[];
  subjects: Subject[];
  onAddClass: (session: Omit<ClassSession, 'id'>) => void;
  onUpdateClass: (id: string, patch: Partial<Omit<ClassSession, 'id'>>) => void;
  onDeleteClass: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const START_HOUR = 8;
const END_HOUR = 19;
const HOUR_HEIGHT = 60; // px per hour
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
const CLASS_TYPES: ClassType[] = ['Lecture', 'Lab', 'Seminar'];

interface ClassFormState {
  subjectName: string;
  subjectCode: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
  type: ClassType;
  color: AccentColor;
}

export function TimetableView({
  classes,
  subjects,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onNotify,
}: TimetableViewProps) {
  const todayDay = getTodayDayOfWeek();
  const [mobileDay, setMobileDay] = useState<DayOfWeek>(todayDay ?? 'Mon');
  const [showSaturday, setShowSaturday] = useState(() => classes.some((c) => c.day === 'Sat'));

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClassSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClassSession | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<ClassFormState>({
    subjectName: '',
    subjectCode: '',
    day: 'Mon',
    startTime: '09:00',
    endTime: '10:30',
    room: '',
    instructor: '',
    type: 'Lecture',
    color: 'teal',
  });

  const visibleDays = useMemo(
    () => (showSaturday ? DAYS_OF_WEEK : DAYS_OF_WEEK.slice(0, 5)),
    [showSaturday],
  );

  const weeklyHours = useMemo(() => {
    const mins = classes.reduce((sum, c) => {
      const diff = timeToMinutes(c.endTime) - timeToMinutes(c.startTime);
      return sum + Math.max(0, diff);
    }, 0);
    return (mins / 60).toFixed(1);
  }, [classes]);

  const openCreate = (presetDay?: DayOfWeek) => {
    setEditing(null);
    setForm({
      subjectName: '',
      subjectCode: '',
      day: presetDay ?? mobileDay,
      startTime: '09:00',
      endTime: '10:30',
      room: '',
      instructor: '',
      type: 'Lecture',
      color: 'teal',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (session: ClassSession) => {
    setEditing(session);
    setForm({
      subjectName: session.subjectName,
      subjectCode: session.subjectCode ?? '',
      day: session.day,
      startTime: session.startTime,
      endTime: session.endTime,
      room: session.room,
      instructor: session.instructor,
      type: session.type,
      color: session.color,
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
    const startMins = timeToMinutes(form.startTime);
    const endMins = timeToMinutes(form.endTime);
    if (endMins <= startMins) {
      setFormError('End time must be after start time.');
      return;
    }

    const payload: Omit<ClassSession, 'id'> = {
      subjectName,
      subjectCode: form.subjectCode.trim().toUpperCase() || undefined,
      day: form.day,
      startTime: form.startTime,
      endTime: form.endTime,
      room: form.room.trim() || 'TBA',
      instructor: form.instructor.trim() || '',
      type: form.type,
      color: form.color,
    };

    if (form.day === 'Sat') setShowSaturday(true);

    if (editing) {
      onUpdateClass(editing.id, payload);
      onNotify(`Updated "${subjectName}"`, 'success');
    } else {
      onAddClass(payload);
      onNotify(`Added "${subjectName}" to ${FULL_DAY_NAMES[form.day]}`, 'success');
    }
    setModalOpen(false);
  };

  const mobileDayClasses = useMemo(() => {
    return classes
      .filter((c) => c.day === mobileDay)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [classes, mobileDay]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header Toolbar */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Weekly Classes</div>
            <div className="text-xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {classes.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Weekly Contact Hours</div>
            <div className="text-xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {weeklyHours}h
            </div>
          </div>
          <label className="hidden md:inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={showSaturday}
              onChange={(e) => setShowSaturday(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent)] rounded"
            />
            Show Saturday
          </label>
        </div>

        <button id="add-class-btn" type="button" onClick={() => openCreate()} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          Add Class
        </button>
      </div>

      {/* Mobile Day Selector & List */}
      <div className="md:hidden space-y-3">
        <div className="grid grid-cols-6 gap-1 surface-card rounded-xl p-1">
          {DAYS_OF_WEEK.map((day) => {
            const count = classes.filter((c) => c.day === day).length;
            const active = mobileDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setMobileDay(day)}
                className={`py-2 rounded-lg text-xs font-semibold flex flex-col items-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white dark:text-[#062825]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span>{day}</span>
                <span className="text-[10px] opacity-80 tabular-nums">{count || '·'}</span>
              </button>
            );
          })}
        </div>

        {mobileDayClasses.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={`No classes on ${FULL_DAY_NAMES[mobileDay]}`}
            description="Enjoy your free day or add a lecture, lab, or seminar."
            actionLabel="Add Class"
            onAction={() => openCreate(mobileDay)}
          />
        ) : (
          <div className="space-y-2.5">
            {mobileDayClasses.map((cls) => {
              const palette = ACCENT_COLORS[cls.color] ?? ACCENT_COLORS.teal;
              return (
                <article
                  key={cls.id}
                  className={`rounded-2xl border p-4 ${palette.border} ${palette.softBg}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-semibold uppercase tracking-wide ${palette.text}`}>
                          {cls.type}
                        </span>
                        <span className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                          {cls.startTime} – {cls.endTime}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-[var(--text-primary)]">
                        {cls.subjectName}
                      </h3>
                      <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {cls.room}
                        </span>
                        {cls.instructor && (
                          <span className="inline-flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {cls.instructor}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(cls)}
                        aria-label={`Edit ${cls.subjectName}`}
                        className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cls)}
                        aria-label={`Delete ${cls.subjectName}`}
                        className="p-1.5 rounded-md text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop Weekly Grid */}
      <div className="hidden md:block surface-card rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            {/* Day headers */}
            <div
              className="grid border-b border-[var(--border-subtle)] bg-[var(--bg-surface-alt)]/60"
              style={{ gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))` }}
            >
              <div className="py-3 px-2 text-[11px] font-medium text-[var(--text-muted)] text-center">
                Time
              </div>
              {visibleDays.map((day) => {
                const isToday = day === todayDay;
                return (
                  <div
                    key={day}
                    className={`py-3 px-3 border-l border-[var(--border-subtle)] flex items-center justify-between ${
                      isToday ? 'bg-[var(--accent-soft)]/60' : ''
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold ${
                        isToday ? 'text-[var(--accent-text)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {FULL_DAY_NAMES[day]}
                    </span>
                    <button
                      type="button"
                      onClick={() => openCreate(day)}
                      title={`Add class on ${FULL_DAY_NAMES[day]}`}
                      className="text-[var(--text-muted)] hover:text-[var(--accent-text)] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Time Grid Body */}
            <div
              className="grid relative"
              style={{
                gridTemplateColumns: `64px repeat(${visibleDays.length}, minmax(0, 1fr))`,
                height: `${(END_HOUR - START_HOUR) * HOUR_HEIGHT}px`,
              }}
            >
              {/* Time labels column */}
              <div className="relative select-none">
                {HOURS.slice(0, -1).map((hour) => (
                  <div
                    key={hour}
                    className={`absolute inset-x-0 text-[11px] font-mono tabular-nums text-[var(--text-muted)] text-right pr-2.5 ${
                      hour === START_HOUR ? 'mt-1' : '-mt-2'
                    }`}
                    style={{ top: `${(hour - START_HOUR) * HOUR_HEIGHT}px` }}
                  >
                    {String(hour).padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {/* Day columns */}
              {visibleDays.map((day) => {
                const dayClasses = classes.filter((c) => c.day === day);
                const isToday = day === todayDay;

                return (
                  <div
                    key={day}
                    className={`relative border-l border-[var(--border-subtle)] ${
                      isToday ? 'bg-[var(--accent-soft)]/15' : ''
                    }`}
                  >
                    {/* Hour divider lines */}
                    {HOURS.slice(0, -1).map((hour) => (
                      <div
                        key={hour}
                        className="absolute inset-x-0 border-t border-[var(--border-subtle)]/70"
                        style={{
                          top: `${(hour - START_HOUR) * HOUR_HEIGHT}px`,
                          height: `${HOUR_HEIGHT}px`,
                        }}
                      />
                    ))}

                    {/* Positioned class blocks */}
                    {dayClasses.map((cls) => {
                      const startMins = timeToMinutes(cls.startTime);
                      const endMins = timeToMinutes(cls.endTime);
                      const gridStartMins = START_HOUR * 60;
                      const gridEndMins = END_HOUR * 60;

                      const clampedStart = Math.max(gridStartMins, startMins);
                      const clampedEnd = Math.min(gridEndMins, Math.max(clampedStart + 30, endMins));
                      const top = ((clampedStart - gridStartMins) / 60) * HOUR_HEIGHT + 2;
                      const height = Math.max(46, ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT - 4);
                      const palette = ACCENT_COLORS[cls.color] ?? ACCENT_COLORS.teal;

                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => openEdit(cls)}
                          className={`group absolute left-1.5 right-2 rounded-xl border p-2 text-left overflow-hidden transition-shadow hover:shadow-md cursor-pointer ${palette.border} ${palette.softBg}`}
                          style={{ top: `${top}px`, height: `${height}px` }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${palette.text}`}>
                              {cls.type}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                              {cls.startTime}–{cls.endTime}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] leading-tight line-clamp-2">
                            {cls.subjectName}
                          </div>
                          <div className="mt-1 text-[11px] text-[var(--text-secondary)] truncate">
                            {cls.room}
                            {cls.instructor ? ` · ${cls.instructor}` : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Class Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Class' : 'Add Class'}
        description="Schedule a recurring weekly lecture, lab, or seminar."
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
                list="timetable-subjects-list"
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
                placeholder="e.g., Database Systems"
                autoFocus
              />
              <datalist id="timetable-subjects-list">
                {subjects.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Type
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as ClassType }))}
                className="input-field"
              >
                {CLASS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Day
              </label>
              <select
                value={form.day}
                onChange={(e) => setForm((f) => ({ ...f, day: e.target.value as DayOfWeek }))}
                className="input-field"
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d} value={d}>
                    {FULL_DAY_NAMES[d]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                End Time
              </label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Room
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
                Instructor
              </label>
              <input
                type="text"
                value={form.instructor}
                onChange={(e) => setForm((f) => ({ ...f, instructor: e.target.value }))}
                className="input-field"
                placeholder="Prof. Name"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Block Color
            </label>
            <div className="flex items-center gap-2 pt-1">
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

          <div className="flex items-center justify-between gap-2 pt-2">
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setDeleteTarget(editing);
                }}
                className="text-xs font-medium text-[var(--danger)] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete class
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {editing ? 'Save changes' : 'Add class'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteClass(deleteTarget.id);
            onNotify(`Removed "${deleteTarget.subjectName}"`, 'info');
          }
        }}
        title="Delete class session?"
        message={`Remove "${deleteTarget?.subjectName ?? ''}" (${deleteTarget ? FULL_DAY_NAMES[deleteTarget.day] : ''}) from your weekly timetable?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
