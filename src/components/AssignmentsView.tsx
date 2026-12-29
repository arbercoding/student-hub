import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  Assignment,
  AssignmentPriority,
  AssignmentStatus,
  Subject,
} from '../types';
import { formatShortDate, getCountdownInfo, toDateKey } from '../utils/dates';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface AssignmentsViewProps {
  assignments: Assignment[];
  subjects: Subject[];
  onAddAssignment: (assignment: Omit<Assignment, 'id'>) => void;
  onUpdateAssignment: (id: string, patch: Partial<Omit<Assignment, 'id'>>) => void;
  onDeleteAssignment: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const PRIORITY_STYLE: Record<AssignmentPriority, string> = {
  urgent: 'bg-[var(--danger-soft)] text-[var(--danger)]',
  high: 'bg-[var(--warning-soft)] text-[var(--warning)]',
  medium: 'bg-[var(--info-soft)] text-[var(--info)]',
  low: 'bg-[var(--bg-surface-alt)] text-[var(--text-secondary)]',
};

const PRIORITY_ORDER: Record<AssignmentPriority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

interface TaskFormState {
  title: string;
  subjectName: string;
  dueDate: string;
  dueTime: string;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  description: string;
}

export function AssignmentsView({
  assignments,
  subjects,
  onAddAssignment,
  onUpdateAssignment,
  onDeleteAssignment,
  onNotify,
}: AssignmentsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | AssignmentStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | AssignmentPriority>('all');
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority'>('dueDate');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<TaskFormState>(() => ({
    title: '',
    subjectName: '',
    dueDate: toDateKey(new Date()),
    dueTime: '23:59',
    priority: 'medium',
    status: 'todo',
    description: '',
  }));

  const counts = useMemo(() => {
    const todo = assignments.filter((a) => a.status === 'todo').length;
    const inProgress = assignments.filter((a) => a.status === 'in_progress').length;
    const done = assignments.filter((a) => a.status === 'done').length;
    const overdue = assignments.filter(
      (a) => a.status !== 'done' && getCountdownInfo(a.dueDate, a.dueTime).isPast,
    ).length;
    return { todo, inProgress, done, overdue, total: assignments.length };
  }, [assignments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assignments
      .filter((a) => {
        if (statusFilter === 'open' && a.status === 'done') return false;
        if (statusFilter !== 'all' && statusFilter !== 'open' && a.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && a.priority !== priorityFilter) return false;
        if (q && !`${a.title} ${a.subjectName} ${a.description ?? ''}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Always keep completed items below active items when showing all
        if (statusFilter === 'all') {
          if (a.status === 'done' && b.status !== 'done') return 1;
          if (b.status === 'done' && a.status !== 'done') return -1;
        }
        if (sortBy === 'priority') {
          const pDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
          if (pDiff !== 0) return pDiff;
        }
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [assignments, search, statusFilter, priorityFilter, sortBy]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      subjectName: '',
      dueDate: toDateKey(new Date()),
      dueTime: '23:59',
      priority: 'medium',
      status: 'todo',
      description: '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (task: Assignment) => {
    setEditing(task);
    setForm({
      title: task.title,
      subjectName: task.subjectName,
      dueDate: task.dueDate,
      dueTime: task.dueTime ?? '23:59',
      priority: task.priority,
      status: task.status,
      description: task.description ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setFormError('Assignment title is required.');
      return;
    }
    if (!form.dueDate) {
      setFormError('Due date is required.');
      return;
    }
    const payload: Omit<Assignment, 'id'> = {
      title,
      subjectName: form.subjectName.trim() || 'General',
      dueDate: form.dueDate,
      dueTime: form.dueTime || undefined,
      priority: form.priority,
      status: form.status,
      description: form.description.trim() || undefined,
    };

    if (editing) {
      onUpdateAssignment(editing.id, payload);
      onNotify(`Updated "${title}"`, 'success');
    } else {
      onAddAssignment(payload);
      onNotify(`Added "${title}"`, 'success');
    }
    setModalOpen(false);
  };

  const completionPct = counts.total > 0 ? Math.round((counts.done / counts.total) * 100) : 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Status Overview Strip */}
      <div className="surface-card rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <div className="text-xs text-[var(--text-muted)]">To Do</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
              {counts.todo}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">In Progress</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--accent-text)]">
              {counts.inProgress}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Completed</div>
            <div className="mt-1 text-2xl font-display font-bold tabular-nums text-[var(--success)]">
              {counts.done}
              <span className="text-xs font-normal text-[var(--text-muted)] ml-1.5">
                ({completionPct}%)
              </span>
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--text-muted)]">Overdue</div>
            <div
              className={`mt-1 text-2xl font-display font-bold tabular-nums ${
                counts.overdue > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {counts.overdue}
            </div>
          </div>
        </div>
        <div className="mt-3.5 h-1.5 w-full rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--success)] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Filters & Action Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assignments…"
              className="input-field pl-9"
            />
          </div>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="all">All statuses</option>
            <option value="open">Open only</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Completed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as typeof priorityFilter)}
            className="input-field w-auto min-w-[125px]"
          >
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select
            aria-label="Sort assignments"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="input-field w-auto min-w-[130px]"
          >
            <option value="dueDate">Sort by deadline</option>
            <option value="priority">Sort by priority</option>
          </select>
        </div>

        <button id="add-assignment-btn" type="button" onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          Add Assignment
        </button>
      </div>

      {/* Assignments List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={assignments.length === 0 ? 'No assignments yet' : 'No matching assignments'}
          description={
            assignments.length === 0
              ? 'Keep track of lab reports, essays, and problem sets with priorities and deadlines.'
              : 'Adjust your filters to view other assignments.'
          }
          actionLabel={assignments.length === 0 ? 'Add Assignment' : undefined}
          onAction={assignments.length === 0 ? openCreate : undefined}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((task) => {
            const isDone = task.status === 'done';
            const countdown = getCountdownInfo(task.dueDate, task.dueTime);
            const isOverdue = !isDone && countdown.isPast;

            return (
              <article
                key={task.id}
                className={`surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3.5 transition-opacity ${
                  isDone ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateAssignment(task.id, { status: isDone ? 'todo' : 'done' })
                    }
                    aria-label={isDone ? `Reopen ${task.title}` : `Complete ${task.title}`}
                    className={`mt-0.5 shrink-0 transition-colors cursor-pointer ${
                      isDone
                        ? 'text-[var(--success)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--success)]'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3
                        className={`text-sm font-semibold ${
                          isDone
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${PRIORITY_STYLE[task.priority]}`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="font-medium">{task.subjectName}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                        {formatShortDate(task.dueDate)}
                        {task.dueTime ? ` · ${task.dueTime}` : ''}
                      </span>
                      {!isDone && (
                        <span
                          className={`font-semibold ${
                            isOverdue
                              ? 'text-[var(--danger)]'
                              : countdown.daysLeft <= 2
                                ? 'text-[var(--warning)]'
                                : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {isOverdue ? `Overdue (${countdown.label})` : countdown.label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pl-8 sm:pl-0 shrink-0">
                  <select
                    aria-label={`Status for ${task.title}`}
                    value={task.status}
                    onChange={(e) =>
                      onUpdateAssignment(task.id, { status: e.target.value as AssignmentStatus })
                    }
                    className="input-field w-auto text-xs py-1.5 px-2.5"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    aria-label={`Edit ${task.title}`}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    aria-label={`Delete ${task.title}`}
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add/Edit Assignment Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Assignment' : 'New Assignment'}
        description="Set a deadline, priority level, and current progress."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Assignment Title *
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="input-field"
              placeholder="e.g., Lab Report #3"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Subject
              </label>
              <input
                type="text"
                list="assignment-subjects-list"
                value={form.subjectName}
                onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
                className="input-field"
                placeholder="e.g., Computer Networks"
              />
              <datalist id="assignment-subjects-list">
                {subjects.map((s) => (
                  <option key={s.id} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((f) => ({ ...f, priority: e.target.value as AssignmentPriority }))
                }
                className="input-field"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Due Date *
              </label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Due Time
              </label>
              <input
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm((f) => ({ ...f, dueTime: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as AssignmentStatus }))
                }
                className="input-field"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Details / Notes
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="input-field resize-none"
              placeholder="Submission link, rubric requirements, etc."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save changes' : 'Add assignment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAssignment(deleteTarget.id);
            onNotify(`Deleted "${deleteTarget.title}"`, 'info');
          }
        }}
        title="Delete assignment?"
        message={`Remove "${deleteTarget?.title ?? ''}" from your assignments?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
