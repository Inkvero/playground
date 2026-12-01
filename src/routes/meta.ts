// Title, description and file of every route. Read by the app (document title and meta tags on navigation) and by
// the build (one HTML file per route with these tags, so links shared before any script runs show the right card,
// and sitemap.xml). Keep it free of browser APIs: vite.config.ts imports it.
export interface RouteMeta {
  path: string;
  /** The HTML file the build writes for this route (served for the path by vercel.json and `vite preview`). */
  file: string;
  title: string;
  description: string;
  /** Listed in sitemap.xml. */
  sitemap: boolean;
}

const suffix = ' · Inkvero';

export const ROUTES: RouteMeta[] = [
  {
    path: '/',
    file: 'index.html',
    title: 'Inkvero: open-source PDF viewer, editor and renderer',
    description: 'Inkvero is a family of open-source PDF libraries: a viewer and an editor for React that run in the browser, and a Node library that writes tagged PDF/A-2a. Try them live with sample documents.',
    sitemap: true,
  },
  {
    path: '/showroom',
    file: 'showroom.html',
    title: 'Showroom' + suffix,
    description: 'Sample PDFs to try the Inkvero viewer and editor with, and documents made by the renderer: a brochure with bookmarks, an interactive form with live totals, annotations, a tilted scan for deskew and OCR, a contract to redact, a long report, slides, and a letter, an invoice and a form from the renderer.',
    sitemap: true,
  },
  {
    path: '/viewer',
    file: 'viewer.html',
    title: 'PDF viewer' + suffix,
    description: 'The Inkvero PDF viewer, live: open a sample or your own PDF (it stays in your browser), watch the events it emits and call its API.',
    sitemap: true,
  },
  {
    path: '/editor',
    file: 'editor.html',
    title: 'PDF editor' + suffix,
    description: 'The Inkvero PDF editor, live: edit text, fill forms, annotate, redact, deskew, OCR and sign, entirely in your browser. Feature switches and API shown as code.',
    sitemap: true,
  },
  {
    path: '/renderer',
    file: 'renderer.html',
    title: 'PDF renderer' + suffix,
    description: 'Documents made with @inkvero/pdf-renderer, a Node library that writes tagged, deterministic PDF/A-2a: a letter, an invoice and a form in the live viewer, next to the code that made them.',
    sitemap: true,
  },
  {
    path: '/features',
    file: 'features.html',
    title: 'Features' + suffix,
    description: 'Everything the Inkvero PDF viewer, editor and renderer can do, grouped by task, with honest notes on the limits of redaction, passwords, signatures and generated PDF/A.',
    sitemap: true,
  },
  {
    path: '/developers',
    file: 'developers.html',
    title: 'Developers' + suffix,
    description: 'Install @inkvero/pdf-viewer and @inkvero/pdf-editor and copy the runtime files, or install @inkvero/pdf-renderer in Node: props, handles, theming and integration notes.',
    sitemap: true,
  },
];

export const NOT_FOUND: RouteMeta = {
  path: '/404',
  file: '404.html',
  title: 'Page not found' + suffix,
  description: 'This page does not exist. Try the Inkvero viewer, editor, renderer or the showroom of sample PDFs.',
  sitemap: false,
};

/** The meta of a path; the 404 meta for unknown paths. A trailing slash is ignored. */
export function routeMeta(pathname: string): RouteMeta {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return ROUTES.find((r) => r.path === p) ?? NOT_FOUND;
}
