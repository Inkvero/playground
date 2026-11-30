import { Fragment, useState } from 'react';
import { editor as editorDocs, viewer as viewerDocs } from 'virtual:inkvero-docs';
import { CodeBlock } from '../components/CodeBlock';
import { Info } from '../components/icons';
import { Tabs } from '../components/Tabs';
import { inlineTokens, type PackageDocs } from '../lib/readme';
import { tabPanelProps } from '../lib/tabs';
import { DOCS, REPO_URL } from '../site';

const README_BASE = {
  viewer: `${REPO_URL}/blob/main/packages/pdf-viewer/`,
  editor: `${REPO_URL}/blob/main/packages/pdf-editor/`,
};

/** Inline markdown from a README (code, bold, links) as React nodes. */
function Md({ text, base }: { text: string; base: string }) {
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

function PropsTable({ docs, base }: { docs: PackageDocs; base: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-soft" tabIndex={0} role="region" aria-label={`Props of ${docs.name}`}>
      <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
        <thead className="bg-surface/70 text-xs uppercase tracking-wide text-subtle">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Prop</th>
            <th scope="col" className="px-4 py-3 font-semibold">Type</th>
            <th scope="col" className="px-4 py-3 font-semibold">Default</th>
            <th scope="col" className="px-4 py-3 font-semibold">Description</th>
          </tr>
        </thead>
        <tbody>
          {docs.props.map((p) => (
            <tr key={p.name} className="border-t border-line align-top">
              <th scope="row" className="whitespace-nowrap px-4 py-3 font-mono text-[0.8125rem] font-semibold text-brand-ink">{p.name.replace(/`/g, '')}</th>
              <td className="px-4 py-3 text-muted"><Md text={p.type} base={base} /></td>
              <td className="px-4 py-3 text-muted"><Md text={p.default} base={base} /></td>
              <td className="px-4 py-3 leading-6 text-muted"><Md text={p.description} base={base} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const NEXT_SNIPPET = `// components/PdfEditorClient.tsx
'use client';
import { PdfEditor } from '@inkvero/pdf-editor';
import '@inkvero/pdf-editor/style.css';

export default function PdfEditorClient({ file }: { file?: File }) {
  return <div style={{ height: '100vh' }}><PdfEditor file={file} assets="/inkvero/" /></div>;
}

// app/edit/page.tsx (or any client component)
'use client';
import dynamic from 'next/dynamic';
const PdfEditorClient = dynamic(() => import('../../components/PdfEditorClient'), { ssr: false });`;

const THEME_SNIPPET = `/* two classes, so the rule wins over the component's defaults
   whatever order the stylesheets load in */
.inkvero.my-brand {
  --inkvero-accent: #6c4cf6;
  --inkvero-accent-strong: #6042e8;
  --inkvero-accent-soft: #eeeafe;
}

/* <PdfViewer className="my-brand" … /> */`;

const sections = [
  { id: 'install', label: 'Install' },
  { id: 'runtime-files', label: 'Runtime files' },
  { id: 'usage', label: 'Usage' },
  { id: 'props', label: 'Props and handles' },
  { id: 'theming', label: 'Theming' },
  { id: 'integration', label: 'Integration notes' },
  { id: 'links', label: 'Documentation' },
];

export default function Developers() {
  const [pkg, setPkg] = useState<'viewer' | 'editor'>('viewer');
  const docs = pkg === 'viewer' ? viewerDocs : editorDocs;
  const base = README_BASE[pkg];
  const tabs = (id: string) => (
    <Tabs
      idBase={id}
      label="Package"
      value={pkg}
      onChange={(v) => setPkg(v as 'viewer' | 'editor')}
      tabs={[{ id: 'viewer', label: 'Viewer' }, { id: 'editor', label: 'Editor' }]}
    />
  );
  return (
    <>
      <section className="hero-glow border-b border-line/70">
        <div className="container-page py-14 sm:py-16">
          <p className="eyebrow">Developers</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Add Inkvero to your React app</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">
            Install a package, copy its runtime files into your public folder, and render the component inside an element with a
            height. The snippets and tables below are read from the package READMEs when this site is built.
          </p>
        </div>
      </section>
      <div className="container-page grid gap-12 py-14 lg:grid-cols-[13rem_minmax(0,1fr)] lg:py-16">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1 border-l border-line">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-sm text-muted hover:border-brand hover:text-ink">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-16">
          <section id="install" aria-labelledby="install-title" className="scroll-mt-24">
            <h2 id="install-title" className="text-2xl font-bold tracking-tight">Install</h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted">
              React and React DOM 18 or later are peer dependencies. Pick the viewer for reading only (it contains no editing code),
              or the editor for everything.
            </p>
            <div className="mt-5 grid gap-4">
              <CodeBlock title="@inkvero/pdf-viewer" code={viewerDocs.install} />
              <CodeBlock title="@inkvero/pdf-editor" code={editorDocs.install} />
            </div>
          </section>

          <section id="runtime-files" aria-labelledby="assets-title" className="scroll-mt-24">
            <h2 id="assets-title" className="text-2xl font-bold tracking-tight">Runtime files</h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted">
              The pdf.js worker and its data, the editor’s Liberation fonts and the OCR engine are loaded at run time from your own
              site, not bundled. <code className="font-mono text-sm">inkvero-copy-assets</code> copies them into a folder you serve;
              pass that folder as <code className="font-mono text-sm">assets</code> (the default is <code className="font-mono text-sm">inkvero/</code> relative to the page).
            </p>
            <div className="mt-5 grid gap-4">
              <CodeBlock title="viewer: pdfjs/" code={viewerDocs.assets} />
              <CodeBlock title="editor: pdfjs/, fonts/, ocr/" code={editorDocs.assets} />
            </div>
            <p className="mt-4 flex max-w-3xl gap-2 text-sm leading-6 text-muted">
              <Info width={16} height={16} className="mt-1 shrink-0 text-brand-deep" />
              <span>Run it again after every update of the packages, for example in a <code className="font-mono">predev</code> and{' '}
              <code className="font-mono">prebuild</code> script. This site copies them into a folder named after the installed versions,
              so the files can be cached for a year without an old worker meeting a new page.</span>
            </p>
          </section>

          <section id="usage" aria-labelledby="usage-title" className="scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 id="usage-title" className="text-2xl font-bold tracking-tight">Usage</h2>
              {tabs('usage')}
            </div>
            <div {...tabPanelProps('usage', pkg)} className="mt-5 space-y-4">
              <p className="max-w-2xl leading-7 text-muted"><Md text={docs.intro} base={base} /></p>
              <CodeBlock title={`${docs.name}: usage`} code={docs.usage} />
            </div>
          </section>

          <section id="props" aria-labelledby="props-title" className="scroll-mt-24">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 id="props-title" className="text-2xl font-bold tracking-tight">Props and handles</h2>
              {tabs('props')}
            </div>
            <div {...tabPanelProps('props', pkg)} className="mt-5 space-y-6">
              <PropsTable docs={docs} base={base} />
              <div>
                <h3 className="text-lg font-semibold">Imperative handle</h3>
                <p className="mt-2 max-w-2xl leading-7 text-muted">Pass a ref to call the component from your own code.</p>
                <CodeBlock className="mt-4" title={`${docs.name}: ref`} code={docs.handle} />
              </div>
            </div>
          </section>

          <section id="theming" aria-labelledby="theming-title" className="scroll-mt-24">
            <h2 id="theming-title" className="text-2xl font-bold tracking-tight">Theming</h2>
            <p className="mt-3 max-w-2xl leading-7 text-muted">
              The stylesheets style only elements inside the component’s root and have no global rules. Colours are CSS custom
              properties on that root (<code className="font-mono text-sm">.inkvero</code>), so a class on the component can change them.
              This site uses the brand purple this way.
            </p>
            <CodeBlock className="mt-5" title="your stylesheet" code={THEME_SNIPPET} />
          </section>

          <section id="integration" aria-labelledby="integration-title" className="scroll-mt-24">
            <h2 id="integration-title" className="text-2xl font-bold tracking-tight">Integration notes</h2>
            <ul className="mt-5 grid gap-4 md:grid-cols-2">
              {[
                ['One editor per page', 'The editor keeps its document in one store per page, so only one <PdfEditor> can be mounted at a time. Viewers can be used alongside it, and several viewers on one page are fine.'],
                ['Client-side only', 'Both components need a browser. In Next.js, put them in a client component and import that with next/dynamic and ssr: false (below).'],
                ['Give it a height', 'The components fill the element they are placed in. The editor must not sit inside an element with a CSS transform, filter or contain, because its menus use fixed positioning.'],
                ['Browser storage and keys', 'The editor keeps recovery copies in IndexedDB and a few settings in localStorage of your origin, and takes over Ctrl/⌘ S, O and P while a document is open. globalShortcuts, recovery and warnOnUnload change that.'],
                ['Content-Security-Policy', 'The components load their workers from your origin, and OCR and pdf.js need WebAssembly (\'wasm-unsafe-eval\'); rendered pages use blob: and data: URLs. This site’s vercel.json is a working example.'],
                ['Browsers', 'Verified in desktop Chrome. Safari and Firefox are expected to work but have not been verified yet.'],
              ].map(([t, d]) => (
                <li key={t} className="card p-5">
                  <h3 className="font-semibold">{t}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{d}</p>
                </li>
              ))}
            </ul>
            <CodeBlock className="mt-6" title="Next.js (App Router)" code={NEXT_SNIPPET} />
          </section>

          <section id="links" aria-labelledby="links-title" className="scroll-mt-24">
            <h2 id="links-title" className="text-2xl font-bold tracking-tight">Documentation</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ['Getting started', DOCS.gettingStarted],
                ['Viewer guide', DOCS.viewerGuide],
                ['Editor guide', DOCS.editorGuide],
                ['Features', DOCS.features],
                ['Known limits', DOCS.knownLimits],
                ['Architecture', DOCS.architecture],
              ].map(([t, href]) => (
                <li key={t}>
                  <a href={href} className="card flex items-center justify-between p-4 font-medium hover:shadow-lift">
                    {t} <span aria-hidden="true" className="text-brand-deep">→</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
