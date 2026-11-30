import { ArrowRight, FeatureIcon, Info } from '../components/icons';
import { FEATURE_GROUPS } from '../lib/features';
import { Link } from '../lib/router';
import { getSample } from '../lib/samples';
import { DOCS } from '../site';

export default function Features() {
  return (
    <>
      <section className="hero-glow border-b border-line/70">
        <div className="container-page py-14 sm:py-16">
          <p className="eyebrow">Features</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">Everything Inkvero does</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted">
            Grouped by task. The viewer has the features under View; the editor has all of them. Each card opens the sample that
            suits it.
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
        <div className="container-page mt-10">
          <p className="rounded-2xl border border-line bg-surface/60 p-5 text-[0.9375rem] leading-7 text-muted">
            Verified in desktop Chrome. Safari and Firefox are expected to work but have not been verified yet, and touch input has
            been tested with simulated touch events only. The complete list is in{' '}
            <a className="link" href={DOCS.features}>docs/features.md</a>, and what each feature does not do in{' '}
            <a className="link" href={DOCS.knownLimits}>docs/known-limits.md</a>.
          </p>
        </div>
      </section>
    </>
  );
}
