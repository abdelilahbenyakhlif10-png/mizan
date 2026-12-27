import React from 'react';
import {
  Dumbbell,
  Home,
  LineChart,
  Moon,
  Sun,
  User,
  Utensils,
} from 'lucide-react';
import type { AppTab, ThemeMode } from '../types';

interface LayoutProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'today', label: "Aujourd'hui", icon: Home },
  { id: 'journal', label: 'Journal', icon: Utensils },
  { id: 'workout', label: 'Séance', icon: Dumbbell },
  { id: 'progress', label: 'Progrès', icon: LineChart },
  { id: 'profile', label: 'Profil', icon: User },
];

export const MizanLogo: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="36" height="36" rx="10" fill="var(--accent)" />
    {/* Minimal original balance / Mizan glyph */}
    <path
      d="M18 8v19M10 14h16M12.5 27h11"
      stroke="#F7F5F0"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
    <path
      d="M10 14l-2.6 5.5a3 3 0 0 0 5.2 0L10 14Zm16 0l-2.6 5.5a3 3 0 0 0 5.2 0L26 14Z"
      fill="#F7F5F0"
      fillOpacity="0.92"
    />
  </svg>
);

export const Layout: React.FC<LayoutProps> = ({
  activeTab,
  onTabChange,
  theme,
  onToggleTheme,
  headerRight,
  children,
}) => {
  const isDark =
    theme === 'dark' ||
    (theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div className="min-h-full flex flex-col md:flex-row bg-[var(--bg)] text-[var(--ink)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)] z-30">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[var(--border)] zellige-strip">
          <MizanLogo size={34} />
          <div>
            <div className="text-lg font-bold tracking-tight leading-none">Mizan</div>
            <div className="text-xs text-[var(--ink-soft)] mt-1">Nutrition &amp; Musculation</div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--ink-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border)] flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--ink-soft)]">Données locales · Hors ligne</span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Passer en thème clair' : 'Passer en thème sombre'}
            className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink)] hover:bg-[var(--border)] cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-screen">
        {/* Mobile Header (Safe Area aware for iPhone 11 notch) */}
        <header className="md:hidden sticky top-0 z-20 bg-[var(--bg)]/95 backdrop-blur border-b border-[var(--border)] safe-pt px-4 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MizanLogo size={28} />
            <span className="text-lg font-bold tracking-tight">Mizan</span>
          </div>
          <div className="flex items-center gap-2">
            {headerRight}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Passer en thème clair' : 'Passer en thème sombre'}
              className="w-10 h-10 flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 py-5 pb-28 md:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (iPhone 11 home-indicator aware) */}
        <nav
          aria-label="Navigation mobile"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--surface)]/95 backdrop-blur border-t border-[var(--border)] safe-nav-pb pt-1.5 px-2 grid grid-cols-5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 min-h-[48px] rounded-xl transition-colors cursor-pointer ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--ink-soft)]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-9 h-7 rounded-full transition-colors ${
                    active ? 'bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-semibold leading-none">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
