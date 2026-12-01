import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/clipboard';
import { Check, Copy } from './icons';

export function CopyButton({ text, label = 'Copy', className = '' }: { text: string; label?: string; className?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const onClick = async () => {
    setState((await copyText(text)) ? 'done' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 1800);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${className}`}
    >
      {state === 'done' ? <Check width={14} height={14} /> : <Copy width={14} height={14} />}
      <span aria-live="polite">{state === 'done' ? 'Copied' : state === 'failed' ? 'Copy failed' : label}</span>
    </button>
  );
}

/** A dark code block with a title bar and a copy button. */
export function CodeBlock({ code, title, className = '', scroll = false }: { code: string; title?: string; className?: string; scroll?: boolean }) {
  return (
    <div className={`overflow-hidden rounded-2xl bg-navy shadow-soft ring-1 ring-navy/5 ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <span className="truncate font-mono text-xs text-slate-400">{title ?? ''}</span>
        <CopyButton text={code} />
      </div>
      <pre className={`overflow-x-auto px-4 py-4 text-[0.8125rem] leading-6 text-slate-100${scroll ? ' max-h-[34rem] overflow-y-auto' : ''}`} tabIndex={0}>
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}
