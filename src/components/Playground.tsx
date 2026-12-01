// Shared parts of the viewer and editor pages: the document picker, side panels, switches and the event log.
import { useId, type ReactNode } from 'react';
import { clock } from '../lib/format';
import type { LogEntry } from '../lib/hooks';
import { SAMPLES, type SampleId } from '../lib/samples';
import { Close } from './icons';

/** Which document is open: a sample, or a file the visitor picked. */
export type DocChoice = { kind: 'sample'; id: SampleId } | { kind: 'file'; file: File };

export function DocPicker({ value, onSample }: { value: DocChoice; onSample: (id: SampleId) => void }) {
  const id = useId();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor={id} className="hidden text-sm font-medium text-muted sm:block">Document</label>
      <select
        id={id}
        className="field min-w-0 max-w-[15rem] py-1.5 pr-8 text-sm font-medium"
        value={value.kind === 'sample' ? value.id : '__file'}
        onChange={(e) => onSample(e.target.value as SampleId)}
      >
        <optgroup label="Samples">
          {SAMPLES.filter((s) => !s.example).map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </optgroup>
        <optgroup label="Made with the renderer">
          {SAMPLES.filter((s) => s.example).map((s) => (
            <option key={s.id} value={s.id}>{s.title}</option>
          ))}
        </optgroup>
        {value.kind === 'file' && <option value="__file" disabled>Your file: {value.file.name}</option>}
      </select>
    </div>
  );
}

/** A side panel: in the layout on wide screens, a drawer over the component on narrow ones. */
export function SidePanel({ title, side, onClose, children, id, width = 'lg:w-[23rem]' }: {
  title: string;
  side: 'left' | 'right';
  onClose: () => void;
  children: ReactNode;
  id: string;
  width?: string;
}) {
  const edge = side === 'left' ? 'left-0 border-r' : 'right-0 border-l';
  return (
    <aside
      id={id}
      aria-label={title}
      className={`absolute inset-y-0 ${edge} z-30 flex w-[min(23rem,calc(100%-2.5rem))] flex-col border-line bg-white shadow-[0_0_40px_-10px_rgb(15_23_42/0.35)] lg:static lg:z-auto lg:shadow-none ${width} lg:shrink-0`}
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-4">
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        <button type="button" className="btn btn-ghost btn-sm -mr-2 min-h-8 px-2" onClick={onClose}>
          <Close width={16} height={16} />
          <span className="sr-only">Close {title.toLowerCase()}</span>
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>
  );
}

export function PanelSection({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-4 last:border-b-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-subtle">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A labelled on/off switch. */
export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <label htmlFor={id} className="min-w-0 cursor-pointer text-sm">
        <span className="font-medium text-ink">{label}</span>
        {hint && <span className="block text-xs text-subtle">{hint}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative mt-0.5 inline-flex h-6 w-10 shrink-0 items-center rounded-full bg-line transition-colors aria-checked:bg-brand-deep"
      >
        <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[1.125rem]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

export function Log({ entries, empty }: { entries: LogEntry[]; empty: string }) {
  if (!entries.length) return <p className="text-sm text-subtle">{empty}</p>;
  return (
    <ol aria-label="Event log" className="space-y-1.5 font-mono text-xs" aria-live="polite" aria-relevant="additions">
      {entries.map((e) => (
        <li key={e.id} className="rounded-lg bg-surface/70 px-2.5 py-1.5">
          <span className="text-subtle">{clock(e.time)}</span>{' '}
          <span className={e.kind === 'error' ? 'font-semibold text-[#b42318]' : e.kind === 'call' ? 'font-semibold text-accent-ink' : 'font-semibold text-brand-ink'}>{e.name}</span>
          {e.detail && <span className="block break-words text-muted">{e.detail}</span>}
        </li>
      ))}
    </ol>
  );
}
