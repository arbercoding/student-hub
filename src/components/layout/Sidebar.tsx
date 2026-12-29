import { BookOpen, Moon, Settings, Sun } from 'lucide-react';
import type { AcademicSettings, GpaSummary, ViewId } from '../../types';
import type { Theme } from '../../hooks/useTheme';
import { formatGpa } from '../../utils/gpa';
import { NAV_ITEMS } from './navItems';

interface SidebarProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  summary: GpaSummary;
  settings: AcademicSettings;
  pendingAssignmentsCount: number;
  upcomingExamsCount: number;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  summary,
  settings,
  pendingAssignmentsCount,
  upcomingExamsCount,
  theme,
  onToggleTheme,
  onOpenSettings,
}: SidebarProps) {
  const academicItems = NAV_ITEMS.filter((i) => i.section === 'Academic');
  const planningItems = NAV_ITEMS.filter((i) => i.section === 'Planning');
  const ectsPercent =
    settings.totalDegreeEcts > 0
      ? Math.min(100, Math.round((summary.earnedEcts / settings.totalDegreeEcts) * 100))
      : 0;

  const renderLink = (item: (typeof NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const isActive = activeView === item.id;
    const badge =
      item.id === 'assignments' && pendingAssignmentsCount > 0
        ? pendingAssignmentsCount
        : item.id === 'calendar' && upcomingExamsCount > 0
          ? upcomingExamsCount
          : null;

    return (
      <button
        key={item.id}
        id={`nav-${item.id}`}
        type="button"
        onClick={() => onSelectView(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`group w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
          isActive
            ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
        }`}
      >
        <Icon className="w-[17px] h-[17px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
        <span className="flex-1 text-left truncate">{item.label}</span>
        {badge !== null && (
          <span
            className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md ${
              isActive
                ? 'bg-[var(--bg-surface)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-surface-alt)] text-[var(--text-muted)]'
            }`}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] h-screen sticky top-0">
      {/* Brand */}
      <div className="px-4 h-16 flex items-center gap-2.5 border-b border-[var(--border-subtle)]">
        <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white dark:text-[#062825] shrink-0">
          <BookOpen className="w-4 h-4" strokeWidth={2.4} />
        </div>
        <div className="min-w-0">
          <div className="font-display font-bold text-[15px] leading-tight text-[var(--text-primary)] tracking-tight">
            Student Hub
          </div>
          <div className="text-[11px] text-[var(--text-muted)] truncate">
            {settings.program || '10-Point ECTS Tracker'}
          </div>
        </div>
      </div>

      {/* Live GPA Snapshot */}
      <div className="px-3 pt-4 pb-2">
        <button
          type="button"
          onClick={() => onSelectView('grades')}
          className="w-full text-left rounded-xl bg-[var(--bg-surface-alt)]/80 hover:bg-[var(--bg-hover)] transition-colors px-3.5 py-3 cursor-pointer"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Weighted GPA
            </span>
            <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
              / {settings.maxGrade}.00
            </span>
          </div>
          <div className="mt-0.5 flex items-baseline gap-2">
            <span className="text-2xl font-display font-bold tabular-nums text-[var(--text-primary)] leading-tight">
              {summary.gradedCount > 0 ? formatGpa(summary.gpa) : '—'}
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {summary.earnedEcts} ECTS earned
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${ectsPercent}%` }}
            />
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
            <span>Degree progress</span>
            <span>{ectsPercent}%</span>
          </div>
        </button>
      </div>

      {/* Nav sections */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-2 space-y-5">
        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Academic
          </div>
          <div className="space-y-0.5">{academicItems.map(renderLink)}</div>
        </div>
        <div>
          <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Planning
          </div>
          <div className="space-y-0.5">{planningItems.map(renderLink)}</div>
        </div>
      </nav>

      {/* Footer actions */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-1">
        <button
          id="sidebar-theme-toggle"
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Sun className="w-[17px] h-[17px]" />
            ) : (
              <Moon className="w-[17px] h-[17px]" />
            )}
            <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
          </span>
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {theme === 'dark' ? 'Dark' : 'Light'}
          </span>
        </button>
        <button
          id="sidebar-settings-btn"
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Settings className="w-[17px] h-[17px]" />
          <span>Settings & Data</span>
        </button>
        <div className="px-3 pt-1.5 pb-0.5 flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center text-xs font-bold shrink-0">
            {(settings.studentName || 'S').trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
              {settings.studentName || 'Student'}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {settings.university || 'Saved locally'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
