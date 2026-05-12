'use client';
import clsx from 'clsx';

export function Card({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={clsx('bg-[var(--bg-secondary)] border border-[var(--border)] rounded-md p-4 hover:border-[var(--text-secondary)]/40 transition', className)} style={style}>
      {children}
    </div>
  );
}

export function StatCard({ label, value, change, changeClass, valueClass }: {
  label: string; value: React.ReactNode; change?: React.ReactNode; changeClass?: string; valueClass?: string;
}) {
  return (
    <Card>
      <div className="text-[10px] text-[var(--text-secondary)] uppercase tracking-widest mb-2">{label}</div>
      <div className={clsx('font-display font-bold text-2xl tracking-tight', valueClass)}>{value}</div>
      {change && <div className={clsx('text-[11px] mt-1', changeClass)}>{change}</div>}
    </Card>
  );
}

export function Badge({ children, variant = 'default' }: {
  children: React.ReactNode;
  variant?: 'buy' | 'sell' | 'hold' | 'active' | 'triggered' | 'default';
}) {
  const variants = {
    buy: 'bg-[var(--bull)]/15 text-[var(--bull)]',
    sell: 'bg-[var(--bear)]/15 text-[var(--bear)]',
    hold: 'bg-[var(--warn)]/15 text-[var(--warn)]',
    active: 'bg-[var(--info)]/15 text-[var(--info)]',
    triggered: 'bg-[var(--accent)]/20 text-[var(--accent)]',
    default: 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]'
  };
  return (
    <span className={clsx('inline-block px-2 py-0.5 rounded text-[10px] font-bold tracking-wider', variants[variant])}>
      {children}
    </span>
  );
}

export function Button({ children, onClick, variant = 'primary', className, type = 'button' }: {
  children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'secondary' | 'danger';
  className?: string; type?: 'button' | 'submit';
}) {
  const variants = {
    primary: 'bg-[var(--accent)] text-[var(--bg-primary)] hover:-translate-y-0.5',
    secondary: 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:-translate-y-0.5',
    danger: 'bg-[var(--bear)] text-white hover:-translate-y-0.5'
  };
  return (
    <button
      type={type}
      onClick={onClick}
      className={clsx('px-6 py-3 font-bold text-xs tracking-wider rounded transition uppercase', variants[variant], className)}
    >
      {children}
    </button>
  );
}

export function Input({ value, onChange, placeholder, type = 'text', className }: {
  value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; className?: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={clsx(
        'flex-1 min-w-[200px] bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-primary)] px-4 py-3 text-[13px] tracking-wider uppercase rounded focus:outline-none focus:border-[var(--accent)] transition',
        className
      )}
    />
  );
}

export function Spinner() {
  return (
    <span className="inline-block w-3.5 h-3.5 border-2 border-[var(--border)] border-t-[var(--accent)] rounded-full animate-spin-slow" />
  );
}

export function Alert({ children, variant = 'warn' }: { children: React.ReactNode; variant?: 'warn' | 'success' | 'info' }) {
  const variants = {
    warn: 'bg-[var(--warn)]/8 border-[var(--warn)]/30 text-[var(--warn)]',
    success: 'bg-[var(--bull)]/8 border-[var(--bull)]/30 text-[var(--bull)]',
    info: 'bg-[var(--info)]/8 border-[var(--info)]/30 text-[var(--info)]'
  };
  return (
    <div className={clsx('border rounded px-3.5 py-2.5 text-[11px] mb-4 flex items-start gap-2', variants[variant])}>
      {children}
    </div>
  );
}

export function PanelTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display font-bold text-2xl tracking-tight">{title}</h1>
      {subtitle && <p className="text-[var(--text-secondary)] text-xs mt-1">{subtitle}</p>}
    </div>
  );
}
