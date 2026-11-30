import { useCallback, useEffect, useState } from 'react';

/** True while the window is at least `px` wide. */
export function useWide(px = 1024): boolean {
  const query = `(min-width: ${px}px)`;
  const [wide, setWide] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return wide;
}

export interface LogEntry {
  id: number;
  time: Date;
  kind: 'event' | 'call' | 'error';
  name: string;
  detail: string;
}

let nextLogId = 1;
/** An event log, newest first, at most `max` entries. */
export function useLog(max = 60) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const add = useCallback(
    (kind: LogEntry['kind'], name: string, detail = '') =>
      setEntries((list) => [{ id: nextLogId++, time: new Date(), kind, name, detail }, ...list].slice(0, max)),
    [max],
  );
  const clear = useCallback(() => setEntries([]), []);
  return { entries, add, clear };
}

