import { Fragment } from 'react';
import { inlineTokens } from '../lib/readme';

/** Inline markdown from a README (code, bold, links) as React nodes. */
export function Md({ text, base }: { text: string; base: string }) {
  return (
    <>
      {inlineTokens(text, base).map((t, i) => {
        switch (t.kind) {
          case 'code':
            return <code key={i} className="rounded bg-surface px-1 py-0.5 font-mono text-[0.8125rem] text-ink">{t.text}</code>;
          case 'strong':
            return <strong key={i} className="font-semibold text-ink">{t.text}</strong>;
          case 'link':
            return <a key={i} className="link" href={t.href}>{t.text}</a>;
          default:
            return <Fragment key={i}>{t.text}</Fragment>;
        }
      })}
    </>
  );
}
