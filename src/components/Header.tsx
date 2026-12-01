import { useState } from 'react';
import logo from '../assets/brand/inkvero-logo.svg';
import { Link } from '../lib/router';
import { REPO_URL } from '../site';
import { Close, Github, Menu } from './icons';

const NAV = [
  { to: '/showroom', label: 'Showroom' },
  { to: '/viewer', label: 'Viewer' },
  { to: '/editor', label: 'Editor' },
  { to: '/renderer', label: 'Renderer' },
  { to: '/features', label: 'Features' },
  { to: '/developers', label: 'Developers' },
];

/** The site header. `slim` is the compact bar above the full-height viewer and editor. */
export function Header({ slim = false }: { slim?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <header className={`z-40 border-b border-line/80 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75 ${slim ? '' : 'sticky top-0'}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:shadow-soft">
        Skip to content
      </a>
      <div className={`flex items-center gap-4 ${slim ? 'px-4 sm:px-5 h-14' : 'container-page h-16'}`}>
        <Link to="/" className="flex shrink-0 items-center rounded-lg" aria-label="Inkvero playground, home">
          <img src={logo} alt="" width={slim ? 104 : 120} height={slim ? 28 : 32} className={slim ? 'h-7 w-auto' : 'h-8 w-auto'} />
        </Link>
        <span className="hidden sm:inline rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-brand-ink md:hidden lg:inline">playground</span>
        <nav aria-label="Main" className="ml-auto hidden md:block">
          <ul className="flex items-center gap-0 lg:gap-1">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link
                  to={n.to}
                  className="rounded-lg px-2 py-2 text-sm font-medium text-muted transition-colors lg:px-3 lg:text-[0.9375rem] hover:bg-surface hover:text-ink aria-[current=page]:bg-brand-mist aria-[current=page]:text-brand-ink"
                >
                  {n.label}
                  {n.to === '/renderer' && (
                    <span aria-hidden="true" className="ml-1.5 hidden rounded-full bg-accent-soft px-1.5 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-accent-ink lg:inline">new</span>
                  )}
                </Link>
              </li>
            ))}
            <li>
              <a href={REPO_URL} className="ml-1 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm lg:px-3 lg:text-[0.9375rem] font-medium text-muted hover:bg-surface hover:text-ink">
                <Github width={18} height={18} />
                GitHub
              </a>
            </li>
          </ul>
        </nav>
        <button
          type="button"
          className="btn btn-ghost btn-sm ml-auto md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <Close /> : <Menu />}
          <span className="sr-only">{open ? 'Close menu' : 'Menu'}</span>
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-line bg-white md:hidden">
          <ul className="container-page grid gap-1 py-3">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-surface aria-[current=page]:bg-brand-mist aria-[current=page]:text-brand-ink">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={REPO_URL} className="flex items-center gap-2 rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-surface">
                <Github width={18} height={18} /> GitHub
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
