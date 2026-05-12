'use client';
import { useEffect, useState } from 'react';
import { api, fmt } from '@/lib/api';
import { useTheme } from './ThemeProvider';

export default function Header() {
  const [ihsg, setIhsg] = useState<any>(null);
  const [usd, setUsd] = useState<any>(null);
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const load = async () => {
      try {
        const [i, u] = await Promise.all([
          api('/quote/^JKSE').catch(() => null),
          api('/quote/IDR=X').catch(() => null)
        ]);
        setIhsg(i);
        setUsd(u);
      } catch {}
    };
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="bg-[var(--bg-secondary)] border-b border-[var(--border)] px-3 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between sticky top-0 z-50 backdrop-blur gap-2">
      <div className="flex items-center gap-1.5 sm:gap-2.5 font-display font-bold text-[18px] sm:text-[22px] tracking-tight text-[var(--accent)] flex-shrink-0">
        <span className="text-sm animate-pulse-dot">◆</span>
        TICKR
        <span className="hidden sm:inline-block bg-[var(--bg-tertiary)] text-[var(--text-secondary)] text-[10px] px-2 py-0.5 rounded ml-1 tracking-widest">
          v1.0 NEXT.JS
        </span>
      </div>

      <div className="flex gap-2 sm:gap-6 text-[10px] sm:text-[11px] text-[var(--text-secondary)] items-center overflow-hidden">
        <div className="hidden sm:flex gap-1.5 items-center">
          <span className="w-1.5 h-1.5 bg-[var(--bull)] rounded-full animate-pulse-dot shadow-[0_0_8px_var(--bull)]" />
          LIVE
        </div>

        {ihsg && (
          <div className="flex gap-1 sm:gap-1.5 items-center whitespace-nowrap">
            <span className="hidden xs:inline">IHSG</span>
            <strong className="text-[var(--text-primary)]">{fmt.num(ihsg.price, 2)}</strong>
            <span className={ihsg.changePercent >= 0 ? 'text-[var(--bull)]' : 'text-[var(--bear)]'}>
              {fmt.pct(ihsg.changePercent)}
            </span>
          </div>
        )}

        {usd && (
          <div className="hidden sm:flex gap-1.5 items-center whitespace-nowrap">
            USD/IDR <strong className="text-[var(--text-primary)]">{fmt.num(usd.price)}</strong>
          </div>
        )}

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center justify-center w-8 h-8 rounded bg-[var(--bg-tertiary)] hover:bg-[var(--border)] border border-[var(--border)] transition flex-shrink-0"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="4"/>
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}
