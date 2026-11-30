// Keeps <title>, the description and the social tags in step with the route on client-side navigation. The build
// writes the same tags into each route's HTML file (build/site-plugin.ts), so they are right before any script runs.
import { useEffect } from 'react';
import { SITE_ORIGIN } from '../site';
import type { RouteMeta } from '../routes/meta';

function setMeta(selector: string, value: string) {
  const el = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
  if (!el) return;
  if (el instanceof HTMLLinkElement) el.href = value;
  else el.content = value;
}

export function applyHead(meta: RouteMeta) {
  document.title = meta.title;
  const url = SITE_ORIGIN + (meta.path === '/404' ? '/' : meta.path);
  setMeta('meta[name="description"]', meta.description);
  setMeta('meta[property="og:title"]', meta.title);
  setMeta('meta[property="og:description"]', meta.description);
  setMeta('meta[property="og:url"]', url);
  setMeta('meta[name="twitter:title"]', meta.title);
  setMeta('meta[name="twitter:description"]', meta.description);
  setMeta('link[rel="canonical"]', url);
}

export function useHead(meta: RouteMeta) {
  useEffect(() => applyHead(meta), [meta]);
}
