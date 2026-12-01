import type { ReactNode } from 'react';
import { Link } from '../lib/router';
import { sampleUrl, type Sample } from '../lib/samples';
import { ArrowRight, Code, Eye, Pen } from './icons';
import { PdfThumbnail } from './PdfThumbnail';

export function SampleThumb({ sample, className = '' }: { sample: Sample; className?: string }) {
  const landscape = sample.width > sample.height;
  return (
    <div className={`relative grid aspect-[4/3] place-items-center overflow-hidden bg-gradient-to-br from-brand-mist via-white to-accent-soft/60 p-5 ${className}`}>
      <PdfThumbnail
        url={sampleUrl(sample.id)}
        width={sample.width}
        height={sample.height}
        alt={`First page of “${sample.title}”`}
        className={`rounded-md shadow-[0_1px_2px_rgb(15_23_42/0.08),0_12px_28px_-10px_rgb(15_23_42/0.25)] ring-1 ring-ink/5 ${landscape ? 'w-full' : 'h-full'}`}
      />
      <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-xs font-semibold text-muted shadow-sm ring-1 ring-line">
        {sample.pages} {sample.pages === 1 ? 'page' : 'pages'}
      </span>
    </div>
  );
}

export function SampleCard({ sample, headingLevel = 3 }: { sample: Sample; headingLevel?: 2 | 3 | 4 }) {
  const H = (['h2', 'h3', 'h4'] as const)[headingLevel - 2]!;
  return (
    <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-lift">
      <SampleThumb sample={sample} className="border-b border-line" />
      <div className="flex flex-1 flex-col p-5">
        <H className="text-lg font-semibold tracking-tight text-ink">{sample.title}</H>
        <p className="mt-1.5 text-[0.9375rem] leading-6 text-muted">{sample.summary}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Demonstrates">
          {sample.shows.map((s) => (
            <li key={s} className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-medium text-muted">{s}</li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          <Link to={`/viewer?doc=${sample.id}`} className="btn btn-secondary btn-sm flex-1" aria-label={`View “${sample.title}”`}>
            <Eye width={16} height={16} /> View
          </Link>
          <Link to={`/editor?doc=${sample.id}`} className="btn btn-primary btn-sm flex-1" aria-label={`Edit “${sample.title}”`}>
            <Pen width={16} height={16} /> Edit
          </Link>
          {sample.example && (
            <Link to={`/renderer?example=${sample.example}`} className="btn btn-ghost btn-sm flex-1" aria-label={`See the code of “${sample.title}”`}>
              <Code width={16} height={16} /> See the code
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function SeeAll({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="link inline-flex items-center gap-1.5 no-underline hover:underline">
      {children} <ArrowRight width={16} height={16} />
    </Link>
  );
}
