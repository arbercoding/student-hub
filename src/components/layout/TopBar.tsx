import { BookOpen, Download, Moon, Settings, Sun } from 'lucide-react';
import type { ViewId } from '../../types';
import type { Theme } from '../../hooks/useTheme';
import { NAV_ITEMS } from './navItems';

interface TopBarProps {
  activeView: ViewId;
  theme: Theme;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onExportCsv: () => void;
}

export function TopBar({
  activeView,
  theme,
  onToggleTheme,
  onOpenSettings,
  onExportCsv,
}: TopBarProps) {
  const current = NAV_ITEMS.find((i) => i.id === activeView) ?? NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="h-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lg:hidden w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center text-white dark:text-[#062825] shrink-0">
            <BookOpen className="w-4 h-4" strokeWidth={2.4} />
          </div>
          <div className="min-w-0">
            <h1 className="text-[17px] sm:text-xl font-bold text-[var(--text-primary)] leading-tight truncate">
              {current.label}
            </h1>
            <p className="hidden sm:block text-xs text-[var(--text-muted)] truncate">
              {current.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            id="topbar-export-csv"
            type="button"
            onClick={onExportCsv}
            className="btn-secondary text-xs sm:text-sm py-2 px-3"
            title="Export grades to CSV"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            id="topbar-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            className="lg:hidden btn-secondary p-2"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            id="topbar-settings-btn"
            type="button"
            onClick={onOpenSettings}
            className="lg:hidden btn-secondary p-2"
            aria-label="Open settings and data"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
