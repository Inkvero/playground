// First-page pictures of the sample documents, rendered in the browser with pdf.js (the same pdf.js the viewer
// uses, loaded on demand) and kept for the session. One page at a time, so a gallery does not render seven
// documents at once.
import { ASSETS } from './assets';

const cache = new Map<string, Promise<string>>();
let queue: Promise<unknown> = Promise.resolve();

async function render(url: string, width: number): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = `${ASSETS}pdfjs/pdf.worker.min.mjs`;
  const task = pdfjs.getDocument({
    url,
    cMapUrl: `${ASSETS}pdfjs/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${ASSETS}pdfjs/standard_fonts/`,
    wasmUrl: `${ASSETS}pdfjs/wasm/`,
    iccUrl: `${ASSETS}pdfjs/iccs/`,
  });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', 0.86));
    if (!blob) throw new Error('could not encode the thumbnail');
    return URL.createObjectURL(blob);
  } finally {
    await task.destroy();
  }
}

/** Object URL of a picture of the first page, `width` pixels wide. */
export function thumbnail(url: string, width: number): Promise<string> {
  const key = `${url}@${width}`;
  let p = cache.get(key);
  if (!p) {
    p = queue.then(() => render(url, width));
    queue = p.catch(() => undefined);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}
