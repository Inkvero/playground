import { lazy, Suspense, useState, type ReactNode } from 'react';
import { editor as editorDocs, renderer as rendererDocs, viewer as viewerDocs } from 'virtual:inkvero-docs';
import icon from '../assets/brand/inkvero-icon.svg';
import { CodeBlock } from '../components/CodeBlock';
import { ArrowRight, Code, Eye, FeatureIcon, Github, Lock, Pen, Shield } from '../components/icons';
import { SampleCard, SeeAll } from '../components/SampleCard';
import { Tabs } from '../components/Tabs';
import { tabPanelProps } from '../lib/tabs';
import { FEATURE_GROUPS } from '../lib/features';
import { Link } from '../lib/router';
import { SAMPLES } from '../lib/samples';
import { DOCS, RENDERER_DOCS, REPO_URL } from '../site';

const HeroViewer = lazy(() => import('../components/HeroViewer'));

export function Home() {
  return (
    <>
      <Hero />
      <Libraries />
      <Gallery />
      <FeatureGrid />
      <UseIt />
      <Privacy />
    </>
  );
}

function Hero() {
  return (
    <section className="hero-glow relative overflow-hidden border-b border-line/70">
      <div className="container-page grid grid-cols-[minmax(0,1fr)] items-center gap-10 pb-14 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:pb-20 lg:pt-16">
        <div>
          <div className="flex items-center gap-3">
            <img src={icon} alt="" width={48} height={48} className="h-12 w-12 drop-shadow-[0_8px_16px_rgb(104_70_229/0.35)]" />
            <span className="rounded-full border border-brand/20 bg-white/80 px-3 py-1 text-xs font-semibold text-brand-ink">Apache-2.0 · React 18+ · Node 22+</span>
          </div>
          <h1 className="mt-6 text-[2.5rem] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
            Open-source PDF tools: <span className="gradient-text">view, edit, generate</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
            Two React components for reading and editing PDFs in the browser, and a Node library that writes them. The
            browser components never upload your files: they stay on your device.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/editor" className="btn btn-primary">
              <Pen width={18} height={18} /> Open the editor
            </Link>
            <Link to="/viewer" className="btn btn-secondary">
              <Eye width={18} height={18} /> Try the viewer
            </Link>
            <Link to="/renderer" className="btn btn-secondary">
              <Code width={18} height={18} /> See generated documents
            </Link>
            <a href={REPO_URL} className="btn btn-ghost">
              <Github width={18} height={18} /> GitHub
            </a>
          </div>
          <ul className="mt-8 grid max-w-lg grid-cols-1 gap-2.5 text-[0.9375rem] text-muted sm:grid-cols-2">
            {['Viewer and editor: no uploads, no server', 'Forms, redaction, OCR', 'Edit the document’s own text', 'Tagged PDF/A-2a from code'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-soft text-brand-deep">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7" /></svg>
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="relative">
            <div className="absolute -inset-3 -z-10 rounded-[2rem] bg-gradient-to-br from-brand/25 via-brand-soft/40 to-accent/25 blur-2xl" aria-hidden="true" />
            <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
              <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#f87171]" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" aria-hidden="true" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" aria-hidden="true" />
                <span className="ml-2 truncate font-mono text-xs text-subtle">&lt;PdfViewer file="welcome.pdf" /&gt;</span>
                <span className="ml-auto rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-ink">live</span>
              </div>
              <div className="h-[440px] sm:h-[520px]" role="region" aria-label="Live PDF viewer showing the Welcome to Inkvero brochure">
                <Suspense fallback={<div className="h-full animate-pulse bg-surface motion-reduce:animate-none" aria-busy="true" />}>
                  <HeroViewer />
                </Suspense>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-sm text-subtle">
            This is <code className="font-mono text-[0.8125rem] text-ink">@inkvero/pdf-viewer</code>, running in this page. Scroll, zoom and search it.
          </p>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ eyebrow, title, children, id }: { eyebrow: string; title: string; children?: ReactNode; id: string }) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h2>
      {children && <p className="mt-3 text-lg leading-8 text-muted">{children}</p>}
    </div>
  );
}

function Libraries() {
  const libs = [
    {
      name: '@inkvero/pdf-viewer',
      text: 'Read-only and small: pages, zoom, thumbnails, bookmarks, comments, search, print.',
      tags: ['React', 'browser'],
      to: '/viewer',
      cta: 'Try the viewer',
    },
    {
      name: '@inkvero/pdf-editor',
      text: 'The full editor: text, pages, forms, redaction, OCR, signatures.',
      tags: ['React', 'browser'],
      to: '/editor',
      cta: 'Try the editor',
    },
    {
      name: '@inkvero/pdf-renderer',
      text: 'Lays out letters, invoices and forms from a document tree and writes tagged PDF/A-2a. Same input, same bytes.',
      tags: ['Node', 'server or build step'],
      to: '/renderer',
      cta: 'See what it makes',
      accent: true,
    },
  ];
  return (
    <section aria-labelledby="libraries-title" className="py-20 sm:py-24">
      <div className="container-page">
        <SectionHead id="libraries-title" eyebrow="The libraries" title="One family, three jobs">
          Two React components that run in the browser, and a Node library that generates documents.
        </SectionHead>
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {libs.map((l) => (
            <li key={l.name} className="flex">
              <article className={`card flex w-full flex-col p-6 ${l.accent ? 'border-accent' : ''}`}>
                <h3 className="break-words font-mono text-base font-semibold text-ink">{l.name}</h3>
                <p className="mt-2 text-[0.9375rem] leading-6 text-muted">{l.text}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
                  {l.tags.map((t, i) => (
                    <li key={t} className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${i === 0 ? (l.accent ? 'bg-accent-soft text-accent-ink' : 'bg-brand-soft text-brand-ink') : 'bg-surface text-muted'}`}>{t}</li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <Link to={l.to} className="btn btn-secondary btn-sm">{l.cta} <ArrowRight width={16} height={16} /></Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Gallery() {
  const picks = SAMPLES.filter((s) => ['form', 'scan', 'contract', 'annotated'].includes(s.id));
  const generated = SAMPLES.filter((s) => s.example);
  return (
    <section aria-labelledby="gallery-title" className="py-20 sm:py-24">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHead id="gallery-title" eyebrow="Showroom" title="Try it with real documents">
            Sample PDFs made for this site, each showing off something different. Open one in the viewer or the editor.
          </SectionHead>
          <SeeAll to="/showroom">All {SAMPLES.length} documents</SeeAll>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {picks.map((s) => <SampleCard key={s.id} sample={s} />)}
        </div>
        <div className="mt-14">
          <h3 className="text-xl font-bold tracking-tight text-ink">Made with the renderer</h3>
          <p className="mt-2 max-w-2xl leading-7 text-muted">
            These {generated.length} documents are written as code with <code className="font-mono text-[0.9375rem] text-ink">@inkvero/pdf-renderer</code>.
            They are static files, rendered ahead of time.
          </p>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {generated.map((s) => <SampleCard key={s.id} sample={s} headingLevel={4} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureGrid() {
  return (
    <section aria-labelledby="features-title" className="border-y border-line bg-surface/50 py-20 sm:py-24">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <SectionHead id="features-title" eyebrow="Features" title="A complete PDF editor, in one component">
            The viewer reads; the editor does everything else. All of it runs on the visitor’s computer.
          </SectionHead>
          <SeeAll to="/features">Every feature, with its limits</SeeAll>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_GROUPS.map((g) => (
            <li key={g.id}>
              <Link to={`/features#${g.id}`} className="card flex h-full gap-4 p-5 transition-shadow hover:shadow-lift">
                <span className="icon-tile"><FeatureIcon name={g.icon} /></span>
                <span>
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    {g.title}
                    {g.inViewer && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-ink">viewer too</span>}
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-muted">{g.summary.split('. ')[0]!.replace(/\.$/, '')}.</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function UseIt() {
  const [pkg, setPkg] = useState<'viewer' | 'editor' | 'renderer'>('viewer');
  return (
    <section aria-labelledby="use-title" className="py-20 sm:py-24">
      <div className="container-page grid gap-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-14">
        <div>
          <SectionHead id="use-title" eyebrow="Use it in your app" title="Three packages, a few lines each" />
          <p className="mt-4 text-lg leading-8 text-muted">
            <strong className="font-semibold text-ink">@inkvero/pdf-viewer</strong> is small and read-only.{' '}
            <strong className="font-semibold text-ink">@inkvero/pdf-editor</strong> is the full editor. Both fill the element
            you put them in, and both load their pdf.js worker, fonts and OCR files from your own site.{' '}
            <strong className="font-semibold text-ink">@inkvero/pdf-renderer</strong> is a Node library: it writes tagged
            PDF/A-2a files from a document tree.
          </p>
          <p className="mt-4 text-[0.9375rem] leading-7 text-muted">
            The snippets are taken from the package READMEs when this site is built.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/developers" className="btn btn-secondary">Developer guide <ArrowRight width={16} height={16} /></Link>
            <a href={pkg === 'viewer' ? DOCS.viewerReadme : pkg === 'editor' ? DOCS.editorReadme : RENDERER_DOCS.readme} className="btn btn-ghost">README</a>
          </div>
        </div>
        <div className="min-w-0">
          <Tabs
            idBase="use"
            label="Package"
            value={pkg}
            onChange={(v) => setPkg(v as 'viewer' | 'editor' | 'renderer')}
            tabs={[{ id: 'viewer', label: '@inkvero/pdf-viewer' }, { id: 'editor', label: '@inkvero/pdf-editor' }, { id: 'renderer', label: '@inkvero/pdf-renderer' }]}
          />
          <div {...tabPanelProps('use', pkg)} className="mt-4 space-y-4 rounded-2xl outline-offset-4">
            {pkg === 'renderer' ? (
              <>
                <CodeBlock title="1. Install" code={rendererDocs.install} />
                <CodeBlock title="2. Render a document" code={rendererDocs.example} />
              </>
            ) : (
              <>
                <CodeBlock title="1. Install" code={(pkg === 'viewer' ? viewerDocs : editorDocs).install} />
                <CodeBlock title="2. Copy the runtime files" code={(pkg === 'viewer' ? viewerDocs : editorDocs).assets} />
                <CodeBlock title="3. Use it" code={(pkg === 'viewer' ? viewerDocs : editorDocs).usage} />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Privacy() {
  const points = [
    {
      icon: <Lock width={20} height={20} />,
      title: 'Local only',
      text: 'A PDF you open here is read into this browser tab, edited there and saved back to your device. There is no server that receives documents.',
    },
    {
      icon: <Shield width={20} height={20} />,
      title: 'No uploads, no tracking',
      text: 'This site has no analytics, no cookies and no third-party scripts or fonts. Its security policy only lets the page talk to its own origin. The generated documents are static files, rendered ahead of time by a script in this site’s repository; nothing is rendered on a server.',
    },
    {
      icon: <FeatureIcon name="bookmark" />,
      title: 'The recovery copy',
      text: 'While a document in the editor has unsaved changes, a copy is kept in this browser’s storage so a closed tab can be restored. It never leaves the device and is deleted when you download or discard.',
    },
    {
      icon: <FeatureIcon name="protect" />,
      title: 'Honest about limits',
      text: 'Redaction, passwords and signatures have documented limits. Read them before you rely on these features.',
      link: { href: DOCS.knownLimits, label: 'Known limits' },
    },
  ];
  return (
    <section aria-labelledby="privacy-title" className="pb-24">
      <div className="container-page">
        <div className="overflow-hidden rounded-[2rem] bg-navy px-6 py-12 text-white sm:px-10 sm:py-14 lg:px-14">
          <div className="max-w-2xl">
            <p className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-accent">Privacy</p>
            <h2 id="privacy-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Your files stay on your device</h2>
            <p className="mt-3 text-lg leading-8 text-slate-300">The viewer and the editor are built to work without a server, and this site is built the same way.</p>
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {points.map((p) => (
              <li key={p.title} className="rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#c4b5fd]">{p.icon}</span>
                <h3 className="mt-4 font-semibold">{p.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">{p.text}</p>
                {p.link && (
                  <a href={p.link.href} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#c4b5fd] underline-offset-4 hover:underline">
                    {p.link.label} <ArrowRight width={14} height={14} />
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
