// A small client-side router: the History API, a context with the current location, and <Link>. The site has a
// handful of flat routes, so a routing library would add more than it saves.
import { useCallback, useEffect, useMemo, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { RouterContext, useRouter, type Location } from './useRouter';


const read = (): Location => ({ pathname: window.location.pathname, search: window.location.search, hash: window.location.hash });

export function Router({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<Location>(read);
  useEffect(() => {
    const onPop = () => setLocation(read());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const url = new URL(to, window.location.href);
    if (url.origin !== window.location.origin) {
      window.location.assign(url.href);
      return;
    }
    const samePage = url.pathname === window.location.pathname;
    window.history[opts?.replace ? 'replaceState' : 'pushState'](null, '', url.pathname + url.search + url.hash);
    setLocation(read());
    if (url.hash) {
      // after the new route has rendered
      requestAnimationFrame(() => document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView());
    } else if (!samePage) window.scrollTo(0, 0);
  }, []);
  const value = useMemo(() => ({ location, navigate }), [location, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; replace?: boolean };

/** An <a> that navigates inside the app for same-origin paths and behaves normally otherwise. */
export function Link({ to, replace, onClick, children, ...rest }: LinkProps) {
  const { navigate, location } = useRouter();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target) return;
    e.preventDefault();
    navigate(to, { replace });
  };
  const current = location.pathname === to.split(/[?#]/)[0];
  return (
    <a href={to} onClick={handle} aria-current={current && !to.includes('#') ? 'page' : undefined} {...rest}>
      {children}
    </a>
  );
}
