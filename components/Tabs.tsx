'use client';
import clsx from 'clsx';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'recommend', label: 'Rekomendasi', icon: '🎯' },
  { id: 'toppicks', label: 'Top Picks', icon: '🔥' },
  { id: 'compare', label: 'Bandingkan', icon: '⚖️' },
  { id: 'technical', label: 'Teknikal', icon: '📈' },
  { id: 'fundamental', label: 'Fundamental', icon: '💰' },
  { id: 'screener', label: 'Screener', icon: '🔍' },
  { id: 'watchlist', label: 'Watchlist', icon: '⭐' },
  { id: 'alerts', label: 'Alert', icon: '🔔' },
  { id: 'backtest', label: 'Backtest', icon: '🧪' },
  { id: 'portfolio', label: 'Portfolio', icon: '💼' },
];

export default function Tabs({ active, onChange }: { active: string; onChange: (id: string) => void }) {
  return (
    <nav className="bg-[var(--bg-secondary)] border-b border-[var(--border)] px-2 sm:px-6 flex overflow-x-auto tabs-scroll">
      {TABS.map(t => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            'px-2.5 sm:px-4 py-3 sm:py-3.5 text-[10px] sm:text-[11px] uppercase tracking-wider whitespace-nowrap transition-all border-b-2 flex items-center gap-1 sm:gap-1.5',
            active === t.id
              ? 'text-[var(--accent)] border-[var(--accent)]'
              : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
          )}
        >
          <span className="text-sm leading-none">{t.icon}</span>
          <span className="hidden sm:inline">{t.label}</span>
          <span className="sm:hidden">{t.label.slice(0, 6)}</span>
        </button>
      ))}
    </nav>
  );
}
