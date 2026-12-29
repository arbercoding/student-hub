import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  AcademicSettings,
  GpaSummary,
  ScholarshipTier,
} from '../types';
import {
  calculateRequiredGradeForTarget,
  evaluateScholarships,
  formatGpa,
} from '../utils/gpa';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { EmptyState } from './ui/EmptyState';
import { Modal } from './ui/Modal';

interface ScholarshipViewProps {
  summary: GpaSummary;
  scholarships: ScholarshipTier[];
  settings: AcademicSettings;
  onAddScholarship: (tier: Omit<ScholarshipTier, 'id'>) => void;
  onUpdateScholarship: (id: string, patch: Partial<Omit<ScholarshipTier, 'id'>>) => void;
  onDeleteScholarship: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

interface TierFormState {
  name: string;
  provider: string;
  minGpa: string;
  minEarnedEcts: string;
  allowFailedSubjects: boolean;
  annualAmount: string;
  currency: string;
  notes: string;
}

const DEFAULT_TIER: TierFormState = {
  name: '',
  provider: '',
  minGpa: '8.5',
  minEarnedEcts: '60',
  allowFailedSubjects: false,
  annualAmount: '1000',
  currency: 'EUR',
  notes: '',
};

export function ScholarshipView({
  summary,
  scholarships,
  settings,
  onAddScholarship,
  onUpdateScholarship,
  onDeleteScholarship,
  onNotify,
}: ScholarshipViewProps) {
  const [useOverride, setUseOverride] = useState(false);
  const [overrideGpa, setOverrideGpa] = useState(summary.gpa.toFixed(2));
  const [overrideEcts, setOverrideEcts] = useState(String(summary.earnedEcts));
  const [overrideFailed, setOverrideFailed] = useState(String(summary.failedCount));
  const [nextSemEcts, setNextSemEcts] = useState('30');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ScholarshipTier | null>(null);
  const [form, setForm] = useState<TierFormState>(DEFAULT_TIER);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScholarshipTier | null>(null);

  const effectiveSummary: GpaSummary = useMemo(() => {
    if (!useOverride) return summary;
    const g = Math.min(10, Math.max(0, Number(overrideGpa) || 0));
    const e = Math.max(0, Number(overrideEcts) || 0);
    const f = Math.max(0, Math.round(Number(overrideFailed) || 0));
    return {
      ...summary,
      gpa: g,
      rawGpa: g,
      earnedEcts: e,
      attemptedEcts: Math.max(summary.attemptedEcts, e),
      weightedPoints: g * Math.max(summary.attemptedEcts, e),
      failedCount: f,
      gradedCount: g > 0 ? Math.max(1, summary.gradedCount) : 0,
    };
  }, [useOverride, overrideGpa, overrideEcts, overrideFailed, summary]);

  const evaluations = useMemo(
    () => evaluateScholarships(effectiveSummary, scholarships),
    [effectiveSummary, scholarships],
  );

  const eligibleEvaluations = evaluations.filter((e) => e.eligible);
  const maxEligibleAmount = eligibleEvaluations.reduce(
    (max, e) => Math.max(max, e.tier.annualAmount),
    0,
  );

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_TIER);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (tier: ScholarshipTier) => {
    setEditing(tier);
    setForm({
      name: tier.name,
      provider: tier.provider,
      minGpa: String(tier.minGpa),
      minEarnedEcts: String(tier.minEarnedEcts),
      allowFailedSubjects: tier.allowFailedSubjects,
      annualAmount: String(tier.annualAmount),
      currency: tier.currency || 'EUR',
      notes: tier.notes ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError('Scholarship name is required.');
      return;
    }
    const minGpa = Number(form.minGpa);
    if (!Number.isFinite(minGpa) || minGpa < 1 || minGpa > 10) {
      setFormError('Minimum GPA must be between 1.0 and 10.0.');
      return;
    }
    const minEarnedEcts = Math.max(0, Number(form.minEarnedEcts) || 0);
    const annualAmount = Math.max(0, Number(form.annualAmount) || 0);

    const payload: Omit<ScholarshipTier, 'id'> = {
      name,
      provider: form.provider.trim() || 'Institution',
      minGpa: Number(minGpa.toFixed(2)),
      minEarnedEcts,
      allowFailedSubjects: form.allowFailedSubjects,
      annualAmount,
      currency: form.currency.trim().toUpperCase() || 'EUR',
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      onUpdateScholarship(editing.id, payload);
      onNotify(`Updated "${name}"`, 'success');
    } else {
      onAddScholarship(payload);
      onNotify(`Added "${name}"`, 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Eligibility Control Panel */}
      <div className="surface-card rounded-2xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Eligibility Profile
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Automatically checked against your transcript — or switch to test mode to explore custom values.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useOverride}
                onChange={(e) => {
                  const next = e.target.checked;
                  if (next) {
                    setOverrideGpa(summary.gpa.toFixed(2));
                    setOverrideEcts(String(summary.earnedEcts));
                    setOverrideFailed(String(summary.failedCount));
                  }
                  setUseOverride(next);
                }}
                className="h-4 w-4 accent-[var(--accent)] rounded"
              />
              Test hypothetical stats
            </label>
            <button type="button" onClick={openCreate} className="btn-primary text-xs py-2 px-3">
              <Plus className="w-4 h-4" />
              Add Scholarship
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {useOverride ? 'Test GPA' : 'Current GPA'}
            </div>
            {useOverride ? (
              <input
                type="number"
                min={0}
                max={10}
                step={0.05}
                value={overrideGpa}
                onChange={(e) => setOverrideGpa(e.target.value)}
                className="input-field font-mono tabular-nums"
              />
            ) : (
              <div className="text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
                {summary.gradedCount > 0 ? formatGpa(summary.gpa) : '—'}
              </div>
            )}
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {useOverride ? 'Test Earned ECTS' : 'Earned ECTS'}
            </div>
            {useOverride ? (
              <input
                type="number"
                min={0}
                max={300}
                value={overrideEcts}
                onChange={(e) => setOverrideEcts(e.target.value)}
                className="input-field font-mono tabular-nums"
              />
            ) : (
              <div className="text-2xl font-display font-bold tabular-nums text-[var(--text-primary)]">
                {summary.earnedEcts}
              </div>
            )}
          </div>

          <div>
            <div className="text-xs text-[var(--text-muted)] mb-1">
              {useOverride ? 'Test Failed Subjects' : 'Failed Subjects'}
            </div>
            {useOverride ? (
              <input
                type="number"
                min={0}
                max={30}
                value={overrideFailed}
                onChange={(e) => setOverrideFailed(e.target.value)}
                className="input-field font-mono tabular-nums"
              />
            ) : (
              <div
                className={`text-2xl font-display font-bold tabular-nums ${
                  summary.failedCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                }`}
              >
                {summary.failedCount}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs text-[var(--text-muted)] mb-1">
              Next term ECTS (for gap calc)
            </label>
            <input
              type="number"
              min={1}
              max={90}
              value={nextSemEcts}
              onChange={(e) => setNextSemEcts(e.target.value)}
              className="input-field font-mono tabular-nums"
            />
          </div>

          <div className="col-span-2 lg:col-span-1 rounded-xl bg-[var(--bg-surface-alt)] px-3.5 py-2.5">
            <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              Eligible Now
            </div>
            <div className="text-lg font-display font-bold tabular-nums text-[var(--text-primary)]">
              {eligibleEvaluations.length} / {evaluations.length}
              {maxEligibleAmount > 0 && (
                <span className="ml-1.5 text-xs font-medium text-[var(--success)]">
                  up to {maxEligibleAmount.toLocaleString()} {eligibleEvaluations[0]?.tier.currency}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tier Cards */}
      {evaluations.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No scholarship tiers configured"
          description="Add your university’s merit scholarships or custom GPA goals to check eligibility automatically."
          actionLabel="Add Scholarship Tier"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {evaluations.map((ev) => {
            const { tier, eligible, gpaMet, ectsMet, noFailMet, gpaGap, ectsGap } = ev;
            const progressPct = Math.min(100, Math.round((effectiveSummary.rawGpa / tier.minGpa) * 100));
            const requiredForTier =
              !gpaMet && !useOverride
                ? calculateRequiredGradeForTarget(
                    summary,
                    tier.minGpa,
                    Math.max(1, Number(nextSemEcts) || 30),
                    { passingGrade: settings.passingGrade, maxGrade: settings.maxGrade },
                  )
                : null;

            return (
              <article
                key={tier.id}
                className="surface-card rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">
                          {tier.name}
                        </h3>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            eligible
                              ? 'bg-[var(--success-soft)] text-[var(--success)]'
                              : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]'
                          }`}
                        >
                          {eligible ? 'Eligible' : 'Not yet eligible'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {tier.provider}
                        {tier.annualAmount > 0 && (
                          <>
                            {' · '}
                            <span className="font-mono font-medium text-[var(--text-secondary)]">
                              {tier.annualAmount.toLocaleString()} {tier.currency}/yr
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(tier)}
                        aria-label={`Edit ${tier.name}`}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tier)}
                        aria-label={`Delete ${tier.name}`}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {tier.notes && (
                    <p className="mt-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {tier.notes}
                    </p>
                  )}

                  {/* GPA Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                      <span className="text-[var(--text-muted)]">GPA requirement</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {formatGpa(effectiveSummary.rawGpa)} / {tier.minGpa.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-surface-alt)] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          gpaMet ? 'bg-[var(--success)]' : 'bg-[var(--accent)]'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Requirement Checklist */}
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        {gpaMet ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                        )}
                        Minimum GPA {tier.minGpa.toFixed(2)}
                      </span>
                      <span className="tabular-nums font-medium text-[var(--text-muted)]">
                        {gpaMet ? 'Met' : `+${gpaGap.toFixed(2)} needed`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        {ectsMet ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                        )}
                        At least {tier.minEarnedEcts} earned ECTS
                      </span>
                      <span className="tabular-nums font-medium text-[var(--text-muted)]">
                        {ectsMet ? 'Met' : `${ectsGap} ECTS left`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                        {noFailMet ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0" />
                        )}
                        {tier.allowFailedSubjects ? 'Failed subjects allowed' : 'No failed subjects'}
                      </span>
                      <span className="font-medium text-[var(--text-muted)]">
                        {noFailMet ? 'Met' : `${ev.failedCount} to retake`}
                      </span>
                    </div>
                  </div>
                </div>

                {requiredForTier && (
                  <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                    {requiredForTier.status === 'achievable' ? (
                      <>
                        Need <strong className="font-mono text-[var(--accent-text)]">{requiredForTier.requiredAverage.toFixed(2)}</strong>{' '}
                        avg over your next {nextSemEcts} ECTS to meet GPA.
                      </>
                    ) : requiredForTier.status === 'impossible_high' ? (
                      <span className="text-[var(--danger)]">
                        Needs more than {nextSemEcts} ECTS (max reachable: {requiredForTier.maxPossibleGpa.toFixed(2)}).
                      </span>
                    ) : null}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Add/Edit Tier Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Scholarship Tier' : 'Add Scholarship Tier'}
        description="Configure custom GPA, ECTS, and academic standing requirements."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] rounded-lg px-3 py-2">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Scholarship Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="input-field"
                placeholder="e.g., Merit Tuition Waiver"
                autoFocus
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Provider / Organization
              </label>
              <input
                type="text"
                value={form.provider}
                onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                className="input-field"
                placeholder="University Merit Fund"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Min GPA *
              </label>
              <input
                type="number"
                min={1}
                max={10}
                step={0.05}
                value={form.minGpa}
                onChange={(e) => setForm((f) => ({ ...f, minGpa: e.target.value }))}
                className="input-field font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Min ECTS
              </label>
              <input
                type="number"
                min={0}
                max={300}
                value={form.minEarnedEcts}
                onChange={(e) => setForm((f) => ({ ...f, minEarnedEcts: e.target.value }))}
                className="input-field font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Annual Amount
              </label>
              <input
                type="number"
                min={0}
                value={form.annualAmount}
                onChange={(e) => setForm((f) => ({ ...f, annualAmount: e.target.value }))}
                className="input-field font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Currency
              </label>
              <input
                type="text"
                maxLength={6}
                value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                className="input-field font-mono uppercase"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[var(--bg-surface-alt)] cursor-pointer text-sm">
            <input
              type="checkbox"
              checked={form.allowFailedSubjects}
              onChange={(e) => setForm((f) => ({ ...f, allowFailedSubjects: e.target.checked }))}
              className="h-4 w-4 accent-[var(--accent)] rounded"
            />
            <span className="text-[var(--text-primary)]">
              Allow students with failed subjects to qualify
            </span>
          </label>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Notes
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className="input-field"
              placeholder="Renewal terms, stipend info, etc."
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editing ? 'Save changes' : 'Add scholarship'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteScholarship(deleteTarget.id);
            onNotify(`Removed "${deleteTarget.name}"`, 'info');
          }
        }}
        title="Delete scholarship tier?"
        message={`Remove "${deleteTarget?.name ?? ''}" from your eligibility calculator?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
