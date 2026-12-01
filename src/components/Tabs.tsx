import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface Tab {
  id: string;
  label: ReactNode;
}

/** An accessible tab list (arrow keys, Home, End). The caller renders the panel for `value`. */
export function Tabs({ idBase: base, tabs, value, onChange, label, className = '' }: { idBase: string; tabs: Tab[]; value: string; onChange: (id: string) => void; label: string; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent) => {
    const i = tabs.findIndex((t) => t.id === value);
    const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const n = (next + tabs.length) % tabs.length;
    onChange(tabs[n]!.id);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={`inline-flex max-w-full flex-wrap rounded-xl bg-surface p-1 ${className}`} onKeyDown={onKey}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => { refs.current[i] = el; }}
          role="tab"
          type="button"
          id={`${base}-${t.id}`}
          aria-selected={t.id === value}
          aria-controls={`${base}-panel`}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => onChange(t.id)}
          className="whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink aria-selected:bg-white aria-selected:text-ink aria-selected:shadow-sm"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
