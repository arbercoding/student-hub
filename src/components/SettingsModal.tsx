import { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { AcademicSettings, StudentData } from '../types';
import { downloadJsonBackup, parseJsonBackup } from '../utils/csv';
import { Modal } from './ui/Modal';
import { ConfirmDialog } from './ui/ConfirmDialog';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  data: StudentData;
  onUpdateSettings: (patch: Partial<AcademicSettings>) => void;
  onImportData: (incoming: StudentData) => void;
  onResetSeed: () => void;
  onClearAll: () => void;
  onExportCsv: () => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function SettingsModal({
  open,
  onClose,
  data,
  onUpdateSettings,
  onImportData,
  onResetSeed,
  onClearAll,
  onExportCsv,
  onNotify,
}: SettingsModalProps) {
  const [form, setForm] = useState<AcademicSettings>(data.settings);
  const [prevOpen, setPrevOpen] = useState(open);
  const [confirmMode, setConfirmMode] = useState<'reset' | 'clear' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setForm(data.settings);
    }
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const totalDegreeEcts = Math.max(10, Number(form.totalDegreeEcts) || 180);
    const passingGrade = Math.min(10, Math.max(1, Number(form.passingGrade) || 5));
    onUpdateSettings({
      ...form,
      totalDegreeEcts,
      passingGrade,
      maxGrade: 10,
      minGrade: 1,
    });
    onNotify('Academic settings updated', 'success');
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseJsonBackup(String(reader.result || ''));
      if (!parsed) {
        onNotify('Invalid backup file format', 'error');
        return;
      }
      onImportData(parsed);
      onNotify('Backup restored successfully', 'success');
      onClose();
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Settings & Data"
        description="Configure GPA rules, academic profile, and local backups."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Student Name
              </label>
              <input
                type="text"
                value={form.studentName}
                onChange={(e) => setForm((f) => ({ ...f, studentName: e.target.value }))}
                className="input-field"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                University
              </label>
              <input
                type="text"
                value={form.university}
                onChange={(e) => setForm((f) => ({ ...f, university: e.target.value }))}
                className="input-field"
                placeholder="University name"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Degree Program
              </label>
              <input
                type="text"
                value={form.program}
                onChange={(e) => setForm((f) => ({ ...f, program: e.target.value }))}
                className="input-field"
                placeholder="e.g., BSc Computer Science"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Total Degree ECTS
              </label>
              <input
                type="number"
                min={10}
                max={400}
                step={1}
                value={form.totalDegreeEcts}
                onChange={(e) =>
                  setForm((f) => ({ ...f, totalDegreeEcts: Number(e.target.value) }))
                }
                className="input-field tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Passing Grade (10-pt scale)
              </label>
              <input
                type="number"
                min={1}
                max={10}
                step={0.5}
                value={form.passingGrade}
                onChange={(e) =>
                  setForm((f) => ({ ...f, passingGrade: Number(e.target.value) }))
                }
                className="input-field tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-start gap-3 p-3 rounded-xl bg-[var(--bg-surface-alt)] cursor-pointer">
            <input
              type="checkbox"
              checked={form.includeFailedInGpa}
              onChange={(e) =>
                setForm((f) => ({ ...f, includeFailedInGpa: e.target.checked }))
              }
              className="mt-0.5 h-4 w-4 accent-[var(--accent)] rounded"
            />
            <div>
              <div className="text-sm font-medium text-[var(--text-primary)]">
                Include failed grades in weighted GPA
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                When enabled, graded subjects below {form.passingGrade} still affect GPA but do not
                count toward earned ECTS.
              </div>
            </div>
          </label>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save settings
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-3">
            Local Storage & Backup
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-3">
            All data is automatically saved in your browser’s local storage. Export a CSV of your
            grades or download a full JSON backup anytime.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" onClick={onExportCsv} className="btn-secondary justify-start">
              <Download className="w-4 h-4 text-[var(--accent-text)]" />
              Export grades (CSV)
            </button>
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(data);
                onNotify('JSON backup downloaded', 'success');
              }}
              className="btn-secondary justify-start"
            >
              <Download className="w-4 h-4 text-[var(--text-secondary)]" />
              Download backup (JSON)
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-secondary justify-start"
            >
              <Upload className="w-4 h-4 text-[var(--text-secondary)]" />
              Restore backup (JSON)
            </button>
            <button
              type="button"
              onClick={() => setConfirmMode('reset')}
              className="btn-secondary justify-start"
            >
              <RotateCcw className="w-4 h-4 text-[var(--warning)]" />
              Load sample dataset
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setConfirmMode('clear')}
            className="mt-3 text-xs font-medium text-[var(--danger)] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all academic records
          </button>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmMode === 'reset'}
        onClose={() => setConfirmMode(null)}
        onConfirm={() => {
          onResetSeed();
          onNotify('Sample data loaded', 'info');
          onClose();
        }}
        title="Load sample dataset?"
        message="This will replace your current local records with the demo Computer Engineering dataset."
        confirmLabel="Load sample data"
        destructive={false}
      />

      <ConfirmDialog
        open={confirmMode === 'clear'}
        onClose={() => setConfirmMode(null)}
        onConfirm={() => {
          onClearAll();
          onNotify('All academic records cleared', 'info');
          onClose();
        }}
        title="Clear all records?"
        message="This permanently removes your subjects, exams, assignments, timetable, and simulations from local storage. Consider downloading a backup first."
        confirmLabel="Clear all"
      />
    </>
  );
}
