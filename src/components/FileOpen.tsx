import { useRef } from 'react';
import { Lock, Upload } from './icons';

/** "Open your own PDF": a button with a hidden file input, and the promise that the file stays in the browser. */
export function OpenFileButton({ onFile, accept = 'application/pdf,.pdf', label = 'Open your own PDF', compact = false }: {
  onFile: (f: File) => void;
  accept?: string;
  label?: string;
  compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-3">
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()}>
        <Upload width={16} height={16} />
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = '';
        }}
      />
      <p className="flex items-center gap-1.5 text-xs text-subtle">
        <Lock width={13} height={13} className="shrink-0" />
        {compact ? (
          <>
            <span className="xl:hidden">Stays in your browser</span>
            <span className="hidden xl:inline">Stays in your browser: nothing is uploaded.</span>
          </>
        ) : (
          'Stays in your browser: nothing is uploaded.'
        )}
      </p>
    </div>
  );
}

export function DropOverlay({ show, text = 'Drop a PDF to open it here' }: { show: boolean; text?: string }) {
  if (!show) return null;
  return (
    <div className="pointer-events-none absolute inset-3 z-30 grid place-items-center rounded-2xl border-2 border-dashed border-brand bg-brand-mist/90">
      <div className="text-center">
        <Upload width={28} height={28} className="mx-auto text-brand-deep" />
        <p className="mt-2 font-semibold text-brand-ink">{text}</p>
        <p className="mt-1 text-sm text-muted">It stays in your browser: nothing is uploaded.</p>
      </div>
    </div>
  );
}
