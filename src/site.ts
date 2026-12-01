// Site-wide constants. SITE_ORIGIN is the one place to change when the site moves to its own domain: the
// canonical links, Open Graph URLs, sitemap.xml and robots.txt are all built from it.
export const SITE_ORIGIN = 'https://inkvero-playground.vercel.app';

export const SITE_NAME = 'Inkvero playground';
export const REPO_URL = 'https://github.com/Inkvero/inkvero';
export const PLAYGROUND_REPO_URL = 'https://github.com/Inkvero/playground';
/** A file or folder in the library repository (main branch). */
export const repoDoc = (path: string) => `${REPO_URL}/blob/main/${path}`;

export const DOCS = {
  features: repoDoc('docs/features.md'),
  knownLimits: repoDoc('docs/known-limits.md'),
  gettingStarted: repoDoc('docs/getting-started.md'),
  viewerGuide: repoDoc('docs/viewer.md'),
  editorGuide: repoDoc('docs/editor.md'),
  architecture: repoDoc('docs/architecture.md'),
  viewerReadme: repoDoc('packages/pdf-viewer/README.md'),
  editorReadme: repoDoc('packages/pdf-editor/README.md'),
  brand: `${REPO_URL}/tree/main/resources/brand`,
  security: repoDoc('SECURITY.md'),
  license: repoDoc('LICENSE'),
  issues: `${REPO_URL}/issues`,
} as const;

export const RENDERER_REPO_URL = 'https://github.com/Inkvero/pdf-renderer';
/** A file or folder in the renderer repository (main branch). */
export const rendererDoc = (path: string) => `${RENDERER_REPO_URL}/blob/main/${path}`;

export const RENDERER_DOCS = {
  readme: rendererDoc('README.md'),
  render: rendererDoc('docs/render.md'),
  documentTree: rendererDoc('docs/document-tree.md'),
  limits: rendererDoc('docs/limits.md'),
  errors: rendererDoc('docs/limits.md#errors'),
  issues: `${RENDERER_REPO_URL}/issues`,
} as const;
