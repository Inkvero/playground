import { renderer } from 'virtual:inkvero-docs';
import { ArrowRight, FeatureIcon, Info } from '../components/icons';
import { FEATURE_GROUPS } from '../lib/features';
import { Md } from '../components/Md';
import { Link } from '../lib/router';
import { getSample } from '../lib/samples';
import { DOCS, RENDERER_DOCS, RENDERER_REPO_URL, rendererDoc } from '../site';

const RENDERER_BASE = rendererDoc('');

export default function Features() {
  return (
    <>
      <section className="hero-glow border-b border-line/70">
        <div className="container-page py-14 sm:py-16">
          <p className="eyebrow">Features</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Everything Inkvero does</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">
            Grouped by task. The viewer has the features under View; the editor has all of them. The renderer, a Node library, is at
            the end. Each card opens the sample that suits it.
          </p>
          <nav aria-label="Feature groups" className="mt-8">
            <ul className="flex flex-wrap gap-2">
              {FEATURE_GROUPS.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-muted shadow-sm hover:border-brand/30 hover:text-brand-ink">
                    <FeatureIcon name={g.icon} className="[&_svg]:h-4 [&_svg]:w-4" />
                    {g.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#renderer" className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-muted shadow-sm hover:border-brand/30 hover:text-brand-ink">
                  Renderer
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </section>
      <section aria-label="Feature groups" className="py-14 sm:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          {FEATURE_GROUPS.map((g) => {
            const sample = getSample(g.sample)!;
            return (
              <article key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="card flex scroll-mt-24 flex-col p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <span className="icon-tile h-12 w-12"><FeatureIcon name={g.icon} /></span>
                  <div>
                    <h2 id={`${g.id}-title`} className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-ink">
                      {g.title}
                      <span className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${g.inViewer ? 'bg-accent-soft text-accent-ink' : 'bg-brand-soft text-brand-ink'}`}>
                        {g.inViewer ? 'viewer and editor' : 'editor'}
                      </span>
                    </h2>
                    <p className="mt-2 leading-7 text-muted">{g.summary}</p>
                  </div>
                </div>
                <ul className="mt-5 space-y-2 text-[0.9375rem] leading-6 text-ink">
                  {g.items.map((it) => (
                    <li key={it} className="flex gap-2.5">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                      {it}
                    </li>
                  ))}
                </ul>
                {g.goodToKnow && (
                  <div className="mt-5 space-y-3">
                    {g.goodToKnow.map((n) => (
                      <aside key={n.title} className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-4 text-sm leading-6 text-[#713f12]">
                        <p className="flex items-center gap-2 font-semibold">
                          <Info width={16} height={16} /> Good to know: {n.title.toLowerCase()}
                        </p>
                        <p className="mt-1">{n.text}</p>
                      </aside>
                    ))}
                    <p className="text-sm text-muted">
                      Full details: <a className="link" href={DOCS.knownLimits}>Known limits</a>.
                    </p>
                  </div>
                )}
                <div className="mt-auto pt-6">
                  <Link to={`${g.route}?doc=${g.sample}`} className="btn btn-secondary btn-sm whitespace-normal text-left">
                    Try it in the {g.route === '/viewer' ? 'viewer' : 'editor'} with “{sample.title}” <ArrowRight width={16} height={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <div className="container-page mt-6">
          <section id="renderer" aria-labelledby="renderer-title" className="card scroll-mt-24 p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="renderer-title" className="text-xl font-bold tracking-tight text-ink">Renderer</h2>
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.6875rem] font-semibold text-accent-ink">Node library</span>
            </div>
            <p className="mt-2 max-w-3xl leading-7 text-muted">
              <code className="font-mono text-sm">{renderer.name}</code> writes tagged PDF/A-2a files from a plain document description.
              It runs in Node, not in the browser, and is separate from the viewer and the editor.
            </p>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-line p-5">
                <h3 className="font-semibold text-ink">What it does</h3>
                <ul className="mt-3 space-y-2 text-[0.9375rem] leading-6 text-ink">
                  {renderer.does.map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                      <span><Md text={t} base={RENDERER_BASE} /></span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-[#fde68a] bg-[#fffbeb] p-5 text-[#713f12]">
                <h3 className="flex items-center gap-2 font-semibold">
                  <Info width={16} height={16} /> What it does not do
                  <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-[0.6875rem] font-semibold">Good to know</span>
                </h3>
                <ul className="mt-3 space-y-2 text-[0.9375rem] leading-6">
                  {renderer.doesNot.map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a16207]" aria-hidden="true" />
                      <span><Md text={t} base={RENDERER_BASE} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link to="/renderer" className="btn btn-secondary btn-sm">See what it makes <ArrowRight width={16} height={16} /></Link>
              <a className="link text-sm" href={RENDERER_DOCS.limits}>All limits</a>
            </div>
          </section>
        </div>
        <div className="container-page mt-10">
          <p className="rounded-2xl border border-line bg-surface/60 p-5 text-[0.9375rem] leading-7 text-muted">
            The viewer and editor were verified in desktop Chrome. Safari and Firefox are expected to work but have not been verified
            yet, and touch input has been tested with simulated touch events only. The complete list is in{' '}
            <a className="link" href={DOCS.features}>docs/features.md</a>, and what each feature does not do in{' '}
            <a className="link" href={DOCS.knownLimits}>docs/known-limits.md</a>.
          </p>
          <p className="mt-4 rounded-2xl border border-line bg-surface/60 p-5 text-[0.9375rem] leading-7 text-muted">
            The renderer has its own <a className="link" href={RENDERER_DOCS.readme}>README</a>,{' '}
            <a className="link" href={RENDERER_DOCS.limits}>limits</a> and <a className="link" href={RENDERER_REPO_URL}>repository</a>.
          </p>
        </div>
      </section>
    </>
  );
}
