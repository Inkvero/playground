import logo from '../assets/brand/inkvero-logo.svg';
import { Link } from '../lib/router';
import { DOCS, PLAYGROUND_REPO_URL, RENDERER_DOCS, RENDERER_REPO_URL, REPO_URL } from '../site';

const columns: { title: string; links: { label: string; href: string; internal?: boolean }[] }[] = [
  {
    title: 'Try it',
    links: [
      { label: 'Showroom', href: '/showroom', internal: true },
      { label: 'Viewer', href: '/viewer', internal: true },
      { label: 'Editor', href: '/editor', internal: true },
      { label: 'Renderer', href: '/renderer', internal: true },
      { label: 'Features', href: '/features', internal: true },
    ],
  },
  {
    title: 'Documentation',
    links: [
      { label: 'Getting started', href: DOCS.gettingStarted },
      { label: 'Viewer README', href: DOCS.viewerReadme },
      { label: 'Editor README', href: DOCS.editorReadme },
      { label: 'Known limits', href: DOCS.knownLimits },
      { label: 'Renderer README', href: RENDERER_DOCS.readme },
      { label: 'Renderer limits', href: RENDERER_DOCS.limits },
    ],
  },
  {
    title: 'Project',
    links: [
      { label: 'GitHub', href: REPO_URL },
      { label: 'Renderer on GitHub', href: RENDERER_REPO_URL },
      { label: 'Report an issue', href: DOCS.issues },
      { label: 'Security', href: DOCS.security },
      { label: 'Brand', href: DOCS.brand },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface/60">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <img src={logo} alt="Inkvero" width={130} height={35} className="h-9 w-auto" />
          <p className="mt-4 text-sm leading-6 text-muted">
            Open-source PDF viewer and editor for React, and a Node library that writes PDF/A. The components run in the browser; files never leave the device.
          </p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-sm font-semibold text-ink">{c.title}</h2>
            <ul className="mt-3 space-y-2">
              {c.links.map((l) => (
                <li key={l.label}>
                  {l.internal ? (
                    <Link to={l.href} className="text-sm text-muted hover:text-brand-deep">{l.label}</Link>
                  ) : (
                    <a href={l.href} className="text-sm text-muted hover:text-brand-deep">{l.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-6 text-sm text-subtle sm:flex-row sm:items-center sm:justify-between">
          <p>
            Inkvero is licensed under{' '}
            <a className="underline underline-offset-2 hover:text-ink" href={DOCS.license}>Apache-2.0</a>. This site:{' '}
            <a className="underline underline-offset-2 hover:text-ink" href={PLAYGROUND_REPO_URL}>source on GitHub</a>.
          </p>
          <p>No cookies, no analytics, no uploads.</p>
        </div>
      </div>
    </footer>
  );
}
