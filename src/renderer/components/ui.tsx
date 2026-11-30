/** Shared UI primitives. Every screen builds from these so the design system stays consistent. */
import { Lock } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export const cx = (...c: Array<string | false | null | undefined>): string => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-btn font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' && 'h-7 px-2.5 text-xs',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'lg' && 'h-11 px-5 text-[15px]',
        variant === 'primary' && 'bg-accent text-white hover:bg-accent/90',
        variant === 'secondary' && 'border border-line bg-surface2 text-text hover:bg-hover',
        variant === 'ghost' && 'text-muted hover:bg-hover hover:text-text',
        variant === 'danger' && 'border border-bad/40 bg-bad/10 text-bad hover:bg-bad/20',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ title, actions, children, className, pad = true }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('rounded-card border border-line bg-surface', className)}>
      {(title || actions) && (
        <header className="flex h-11 items-center justify-between gap-3 border-b border-line px-4">
          <h3 className="truncate text-[13px] font-semibold uppercase tracking-wide text-muted">{title}</h3>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, tone, title }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'ok' | 'bad' | 'warn'; title?: string }) {
  return (
    <div title={title} className="min-w-0">
      <div className="truncate text-xs text-muted">{label}</div>
      <div className={cx('num truncate text-lg font-semibold', tone === 'ok' && 'text-ok', tone === 'bad' && 'text-bad', tone === 'warn' && 'text-warn')}>{value}</div>
      {sub && <div className="truncate text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'ok' | 'bad' | 'warn' | 'info' | 'accent'; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex h-5 items-center rounded px-1.5 text-[11px] font-medium',
        tone === 'neutral' && 'bg-hover text-muted',
        tone === 'ok' && 'bg-ok/15 text-ok',
        tone === 'bad' && 'bg-bad/15 text-bad',
        tone === 'warn' && 'bg-warn/15 text-warn',
        tone === 'info' && 'bg-info/15 text-info',
        tone === 'accent' && 'bg-accent/15 text-accent',
      )}
    >
      {children}
    </span>
  );
}

export function Progress({ value, tone = 'accent', className }: { value: number; tone?: 'accent' | 'ok' | 'warn' | 'bad'; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cx('h-1.5 overflow-hidden rounded-full bg-hover', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-300', tone === 'accent' && 'bg-accent', tone === 'ok' && 'bg-ok', tone === 'warn' && 'bg-warn', tone === 'bad' && 'bg-bad')}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  );
}

export function Field({ label, hint, children, locked }: { label: string; hint?: ReactNode; children: ReactNode; locked?: string }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
        <span className="flex items-center gap-1">
          {locked && <Lock size={11} />}
          {label}
        </span>
        {hint && <span className="num text-text/80">{hint}</span>}
      </div>
      {children}
      {locked && <div className="mt-1 text-[11px] text-warn">{locked}</div>}
    </label>
  );
}

export const inputClass =
  'h-9 w-full rounded-btn border border-line bg-surface2 px-2.5 text-sm text-text outline-none focus:border-accent disabled:opacity-50';

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />;
}

export function NumberInput({ value, onChange, min, max, step, className, disabled }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; className?: string; disabled?: boolean }) {
  return (
    <input
      type="number"
      className={cx(inputClass, 'num', className)}
      value={Number.isFinite(value) ? value : 0}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(e) => {
        const v = Number(e.target.value);
        if (Number.isFinite(v)) onChange(v);
      }}
    />
  );
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T;
  options: Array<{ value: T; label: string; disabled?: boolean }>;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <select
      className={inputClass}
      value={String(value)}
      disabled={disabled}
      onChange={(e) => {
        const opt = options.find((o) => String(o.value) === e.target.value);
        if (opt) onChange(opt.value);
      }}
    >
      {options.map((o) => (
        <option key={String(o.value)} value={String(o.value)} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Slider({ value, min, max, step = 1, onChange, disabled }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <input
      type="range"
      className="h-6 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export function Toggle({ checked, onChange, label, disabled, lockedReason }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; lockedReason?: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      title={lockedReason}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-btn px-1 py-1.5 text-left text-sm hover:bg-hover/50 disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span className="flex items-center gap-1.5">
        {lockedReason && <Lock size={12} className="text-warn" />}
        {label}
      </span>
      <span className={cx('relative h-5 w-9 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-hover')}>
        <span className={cx('absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: Array<{ value: T; label: string; disabled?: boolean }>; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-btn border border-line bg-surface2 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cx(
            'h-7 flex-1 rounded-md px-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35',
            value === o.value ? 'bg-accent text-white' : 'text-muted hover:bg-hover hover:text-text',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: Array<{ value: T; label: string }>; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 border-b border-line">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          onClick={() => onChange(tab.value)}
          className={cx('-mb-px border-b-2 px-3 py-2 text-sm font-medium', value === tab.value ? 'border-accent text-text' : 'border-transparent text-muted hover:text-text')}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, width = 520 }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: number }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-in max-h-full w-full overflow-auto rounded-card border border-line bg-surface shadow-2xl" style={{ maxWidth: width }} onMouseDown={(e) => e.stopPropagation()}>
        <header className="border-b border-line px-5 py-3 text-base font-semibold">{title}</header>
        <div className="p-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer>}
      </div>
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      {icon && <div className="text-muted">{icon}</div>}
      <div className="font-medium">{title}</div>
      {text && <div className="max-w-md text-sm text-muted">{text}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Horizontal comparison bar used in benchmarks and rankings. */
export function Bar({ value, max, label, display, highlight }: { value: number; max: number; label: ReactNode; display: string; highlight?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,180px)_1fr_80px] items-center gap-3 text-sm">
      <div className={cx('truncate', highlight ? 'font-semibold text-accent' : 'text-muted')}>{label}</div>
      <div className="h-2 overflow-hidden rounded-full bg-hover">
        <div className={cx('h-full rounded-full', highlight ? 'bg-accent' : 'bg-muted/50')} style={{ width: `${max > 0 ? Math.max(1, (value / max) * 100) : 0}%` }} />
      </div>
      <div className="num text-right">{display}</div>
    </div>
  );
}
