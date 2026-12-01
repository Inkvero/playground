import { PdfViewer } from '@inkvero/pdf-viewer';
import '@inkvero/pdf-viewer/style.css';
import { useId, useState } from 'react';
import { renderer } from 'virtual:inkvero-docs';
import { CodeBlock } from '../components/CodeBlock';
import { Md } from '../components/Md';
import { Tabs } from '../components/Tabs';
import { ASSETS } from '../lib/assets';
import { formatBytes } from '../lib/format';
import { EXAMPLE_IDS, EXAMPLE_POINTS, PDFA_NOTE, RENDERED, getExample } from '../lib/rendered';
import { Link } from '../lib/router';
import { getSample, sampleFileName, sampleIdOf, sampleUrl } from '../lib/samples';
import { tabPanelProps } from '../lib/tabs';
import { useRouter, useSearchParam } from '../lib/useRouter';
import { RENDERER_DOCS, RENDERER_REPO_URL } from '../site';

type ResultTab = 'code' | 'shows' | 'result';

const README_BASE = `${RENDERER_REPO_URL}/blob/main/`;

export default function Renderer() {
  const { navigate } = useRouter();
  const param = useSearchParam('example');
  const example = getExample(param);
  const sampleId = sampleIdOf(example.id);
  const [tab, setTab] = useState<ResultTab>('code');
  const selectId = useId();
  const label = (id: (typeof EXAMPLE_IDS)[number]) => getSample(sampleIdOf(id))?.title ?? id;

  return (
    <>
      <section className="hero-glow border-b border-line/70">
        <div className="container-page py-12 sm:py-14">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className="eyebrow">Node library</span>
            <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs text-muted">{RENDERED.version}</span>
          </p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Generate PDFs from code</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">
            <code className="font-mono text-base">{renderer.name}</code> turns a plain document description into a tagged PDF/A-2a file.
            These documents were rendered ahead of time by a script in this site’s repository and are served as static files; you are
            looking at the result in the live viewer.
          </p>
        </div>
      </section>

      <section aria-label="Examples" className="py-10 sm:py-12">
        <div className="container-page">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
            <label htmlFor={selectId} className="text-sm font-semibold text-ink">Example</label>
            <select
              id={selectId}
              className="field min-w-0 max-w-full text-sm"
              value={example.id}
              onChange={(e) => navigate(`/renderer?example=${e.target.value}`, { replace: true })}
            >
              {EXAMPLE_IDS.map((id) => <option key={id} value={id}>{label(id)}</option>)}
            </select>
            <Link to={`/editor?doc=${sampleId}`} className="btn btn-secondary btn-sm">Open in the editor</Link>
            <a href={sampleUrl(sampleId)} download={sampleFileName(sampleId)} className="btn btn-secondary btn-sm">Download PDF</a>
            <span className="rounded-full bg-brand-mist px-3 py-1 text-xs font-semibold text-brand-ink">rendered ahead of time, not in your browser</span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div
              role="region"
              aria-label={`Live PDF viewer showing ${label(example.id)}`}
              className="h-[480px] min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-soft lg:h-[640px]"
            >
              <PdfViewer
                key={example.id}
                file={sampleUrl(sampleId)}
                assets={ASSETS}
                sidebar={false}
                toolbar={['sidebar', 'pages', 'zoom', 'search']}
                className="pg-brand"
              />
            </div>

            <div className="min-w-0">
              <Tabs
                idBase="rx"
                label="About this example"
                value={tab}
                onChange={(v) => setTab(v as ResultTab)}
                tabs={[{ id: 'code', label: 'Code' }, { id: 'shows', label: 'What it shows' }, { id: 'result', label: 'Result' }]}
              />
              <div {...tabPanelProps('rx', tab)} className="mt-4 min-w-0 rounded-2xl outline-offset-4">
                {tab === 'code' && <CodeBlock title={example.source} code={example.code} scroll />}
                {tab === 'shows' && (
                  <ul className="list-disc space-y-2 pl-5 leading-7 text-muted marker:text-brand">
                    {EXAMPLE_POINTS[example.id].map((p) => <li key={p}>{p}</li>)}
                  </ul>
                )}
                {tab === 'result' && (
                  <>
                    <dl className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-5 gap-y-3 text-sm">
                      <dt className="font-semibold text-ink">Pages</dt>
                      <dd className="text-muted">{example.pages}</dd>
                      <dt className="font-semibold text-ink">Size</dt>
                      <dd className="text-muted">{formatBytes(example.bytes)} ({example.bytes.toLocaleString('en-GB')} bytes)</dd>
                      <dt className="font-semibold text-ink">Standard</dt>
                      <dd className="text-muted">{PDFA_NOTE}</dd>
                      <dt className="font-semibold text-ink">sha256</dt>
                      <dd className="font-mono text-xs leading-5 text-muted [overflow-wrap:anywhere]">{example.sha256}</dd>
                      <dt className="font-semibold text-ink">Renderer</dt>
                      <dd className="text-muted">{example.renderer}</dd>
                    </dl>
                    <p className="mt-4 text-sm leading-6 text-subtle">
                      This site’s tests render it again on every change and require these exact bytes.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="About the library" className="border-t border-line/70 bg-surface/40 py-12">
        <div className="container-page grid gap-8 md:grid-cols-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">Use it</h2>
            <CodeBlock className="mt-3" title="Terminal" code={renderer.install.trim()} />
            <CodeBlock className="mt-3" title="example.mjs" code={renderer.example.trim()} scroll />
            <p className="mt-3 text-sm">
              <Link to="/developers?package=renderer" className="link">Options and details in the developer guide</Link>
            </p>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">What it does</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-7 text-muted marker:text-brand">
              {renderer.does.map((t) => <li key={t}><Md text={t} base={README_BASE} /></li>)}
            </ul>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-ink">What it does not do</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-7 text-muted marker:text-brand">
              {renderer.doesNot.map((t) => <li key={t}><Md text={t} base={README_BASE} /></li>)}
            </ul>
            <a className="btn btn-secondary btn-sm mt-4" href={RENDERER_DOCS.limits}>All limits</a>
          </div>
        </div>
      </section>
    </>
  );
}
