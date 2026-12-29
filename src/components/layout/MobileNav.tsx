import { useState } from 'react';
import { MoreHorizontal, X } from 'lucide-react';
import type { ViewId } from '../../types';
import { NAV_ITEMS } from './navItems';

interface MobileNavProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
}

const PRIMARY_IDS: ViewId[] = ['dashboard', 'grades', 'calendar', 'assignments'];

export function MobileNav({ activeView, onSelectView }: MobileNavProps) {
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryItems = PRIMARY_IDS.map((id) => NAV_ITEMS.find((i) => i.id === id)!);
  const secondaryItems = NAV_ITEMS.filter((i) => !PRIMARY_IDS.includes(i.id));
  const isSecondaryActive = secondaryItems.some((i) => i.id === activeView);

  return (
    <>
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setMoreOpen(false)}
          />
          <div className="fixed bottom-16 inset-x-3 z-50 surface-elevated rounded-2xl p-3 animate-modal-in">
            <div className="flex items-center justify-between px-2 pb-2 mb-1 border-b border-[var(--border-subtle)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                More tools
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {secondaryItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectView(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md grid grid-cols-5 px-1"
      >
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                setMoreOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.7} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
            isSecondaryActive || moreOpen
              ? 'text-[var(--accent-text)]'
              : 'text-[var(--text-muted)]'
          }`}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span>More</span>
        </button>
      </nav>
    </>
  );
}
