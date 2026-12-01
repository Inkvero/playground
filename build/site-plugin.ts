// Build-time parts of the site:
// - `virtual:inkvero-docs`: the install / usage snippets, props tables and handles parsed from the READMEs of the
//   installed packages (one source: the site cannot drift from what the packages document);
// - `__INKVERO_ASSETS__`: the URL of the runtime files (public/inkvero/<key>/, see scripts/assets-key.mjs);
// - one HTML file per route with its own title, description and social tags, plus 404.html, sitemap.xml and
//   robots.txt, all built from SITE_ORIGIN;
// - a preload for the Latin subset of Inter, so text does not shift when the font arrives;
// - `vite preview` serves the routes like Vercel does (vercel.json): known paths get their HTML file, unknown ones
//   404.html with status 404.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { Plugin } from 'vite';
import { assetsKey } from '../scripts/assets-key.mjs';
import { parseReadme, parseRendererReadme } from '../src/lib/readme';
import { NOT_FOUND, ROUTES, type RouteMeta } from '../src/routes/meta';
import { SITE_NAME, SITE_ORIGIN } from '../src/site';

const VIRTUAL = 'virtual:inkvero-docs';
const RESOLVED = '\0' + VIRTUAL;
const require = createRequire(import.meta.url);

/** The README of an installed package (its exports map does not expose it, so go through package.json). */
export function readmeOf(pkg: string): string {
  return readFileSync(path.join(path.dirname(require.resolve(`${pkg}/package.json`)), 'README.md'), 'utf8');
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The head tags of a route. */
export function headTags(meta: RouteMeta): string {
  const url = SITE_ORIGIN + (meta === NOT_FOUND ? '/' : meta.path);
  const image = `${SITE_ORIGIN}/og-image.png`;
  return [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Inkvero: open-source PDF viewer, editor and renderer" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ].join('\n    ');
}

const HEAD_RE = /<!-- route-head -->[\s\S]*?<!-- \/route-head -->/;
const withHead = (html: string, meta: RouteMeta) => html.replace(HEAD_RE, `<!-- route-head -->\n    ${headTags(meta)}\n    <!-- /route-head -->`);

export function sitemap(): string {
  const urls = ROUTES.filter((r) => r.sitemap).map((r) => `  <url><loc>${SITE_ORIGIN}${r.path}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export const robots = () => `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;

export function sitePlugin(): Plugin {
  return {
    name: 'inkvero-site',
    enforce: 'post',
    config: () => ({ define: { __INKVERO_ASSETS__: JSON.stringify(`/inkvero/${assetsKey()}/`) } }),
    resolveId: (id) => (id === VIRTUAL ? RESOLVED : null),
    load(id) {
      if (id !== RESOLVED) return null;
      const viewer = parseReadme(readmeOf('@inkvero/pdf-viewer'));
      const editor = parseReadme(readmeOf('@inkvero/pdf-editor'));
      const renderer = parseRendererReadme(readmeOf('@inkvero/pdf-renderer'));
      return `export const viewer = ${JSON.stringify(viewer)};\nexport const editor = ${JSON.stringify(editor)};\nexport const renderer = ${JSON.stringify(renderer)};\n`;
    },
    // dev and build: the home page's tags in index.html (the app updates them on navigation)
    transformIndexHtml: (html) => withHead(html, ROUTES[0]!),
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (!index || index.type !== 'asset') return;
      let html = String(index.source);
      const font = Object.keys(bundle).find((f) => /inter-latin-wght-normal[^/]*\.woff2$/.test(f));
      if (font) {
        html = html.replace('</title>', `</title>\n    <link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />`);
      }
      index.source = html;
      for (const route of [...ROUTES.slice(1), NOT_FOUND]) {
        this.emitFile({ type: 'asset', fileName: route.file, source: withHead(html, route) });
      }
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap() });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots() });
    },
    configurePreviewServer(server) {
      const dist = path.resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://x');
        const p = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
        const route = ROUTES.find((r) => r.path === p);
        if (route) {
          req.url = '/' + route.file + url.search;
          return next();
        }
        const file = path.join(dist, decodeURIComponent(url.pathname));
        if (file.startsWith(dist) && existsSync(file) && statSync(file).isFile()) return next();
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(readFileSync(path.join(dist, NOT_FOUND.file)));
      });
    },
  };
}
