// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { headTags, robots, sitemap } from '../build/site-plugin';
import { NOT_FOUND, ROUTES, routeMeta } from '../src/routes/meta';
import { REPO_URL, RENDERER_DOCS, SITE_ORIGIN } from '../src/site';

describe('route metadata', () => {
  it('finds routes, ignores a trailing slash and falls back to the 404 page', () => {
    expect(routeMeta('/').path).toBe('/');
    expect(routeMeta('/editor/').path).toBe('/editor');
    expect(routeMeta('/nope')).toBe(NOT_FOUND);
  });

  it('gives every route its own file, title and description', () => {
    expect(new Set(ROUTES.map((r) => r.file)).size).toBe(ROUTES.length);
    expect(new Set(ROUTES.map((r) => r.title)).size).toBe(ROUTES.length);
    for (const r of ROUTES) expect(r.description.length).toBeGreaterThan(60);
  });

  it('keeps titles and descriptions short enough for search results', () => {
    for (const r of [...ROUTES, NOT_FOUND]) {
      expect(r.title.length, r.path).toBeLessThanOrEqual(60);
      expect(r.description.length, r.path).toBeLessThanOrEqual(200);
    }
  });

  it('writes head tags from the one origin constant', () => {
    const tags = headTags(routeMeta('/viewer'));
    expect(tags).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/viewer" />`);
    expect(tags).toContain(`<meta property="og:image" content="${SITE_ORIGIN}/og-image.png" />`);
    expect(tags).toContain('<meta name="twitter:card" content="summary_large_image" />');
    expect(tags).toContain('<title>PDF viewer · Inkvero</title>');
  });

  it('lists the routes in sitemap.xml and points robots.txt at it', () => {
    const xml = sitemap();
    for (const r of ROUTES) expect(xml).toContain(`<loc>${SITE_ORIGIN}${r.path}</loc>`);
    expect(xml).not.toContain('/404');
    expect(robots()).toBe(`User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`);
  });

  it('links the renderer docs and leaves the library repository link alone', () => {
    expect(RENDERER_DOCS.limits).toBe('https://github.com/Inkvero/pdf-renderer/blob/main/docs/limits.md');
    expect(RENDERER_DOCS.issues).toBe('https://github.com/Inkvero/pdf-renderer/issues');
    expect(REPO_URL).toBe('https://github.com/Inkvero/inkvero');
  });

  it('has a vercel.json rewrite for every route', () => {
    const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as {
      rewrites: { source: string; destination: string }[];
    };
    for (const r of ROUTES.slice(1)) expect(rewrites).toContainEqual({ source: r.path, destination: '/' + r.file });
  });

  it('writes head tags and a sitemap entry for /renderer', () => {
    expect(headTags(routeMeta('/renderer'))).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/renderer" />`);
    expect(sitemap()).toContain('/renderer</loc>');
  });

  it('speaks of three libraries in the metadata', () => {
    const home = routeMeta('/');
    expect(home.title).toBe('Inkvero: open-source PDF viewer, editor and renderer');
    expect(home.description).toContain('a Node library that writes tagged PDF/A-2a');
    for (const p of ['/showroom', '/features', '/developers']) expect(routeMeta(p).description).toContain('renderer');
    expect(headTags(home)).toContain('og:image:alt" content="Inkvero: open-source PDF viewer and editor"');
  });
});
