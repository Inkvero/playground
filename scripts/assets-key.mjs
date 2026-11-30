// The runtime files of the Inkvero components (pdf.js worker and data, fonts, OCR engine and language data) are
// served from public/inkvero/<key>/, where <key> changes whenever one of the packages they come from changes.
// The folder can therefore be cached as immutable: a new release lands in a new folder, so a cached pdf.js worker
// can never be paired with a newer pdf.js in the page bundle.
//
// The key is derived from package-lock.json (the integrity hashes of the packages that ship runtime files), so a
// re-packed tarball with an unchanged version number still gets a new folder.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const RUNTIME_PACKAGES = [
  '@inkvero/pdf-viewer',
  '@inkvero/pdf-editor',
  'pdfjs-dist',
  'tesseract.js',
  'tesseract.js-core',
  '@tesseract.js-data/eng',
  '@tesseract.js-data/deu',
];

/** Short hash of the locked versions of the packages that ship runtime files. */
export function assetsKey(lockfileUrl = new URL('../package-lock.json', import.meta.url)) {
  const lock = JSON.parse(readFileSync(lockfileUrl, 'utf8'));
  const hash = createHash('sha256');
  for (const name of RUNTIME_PACKAGES) {
    const entry = lock.packages?.[`node_modules/${name}`];
    hash.update(`${name}@${entry?.version ?? '-'}#${entry?.integrity ?? '-'}\n`);
  }
  return hash.digest('hex').slice(0, 10);
}
