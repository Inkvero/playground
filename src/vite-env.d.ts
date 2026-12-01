/// <reference types="vite/client" />

/** URL of the runtime files of the Inkvero components (pdf.js, fonts, OCR), e.g. "/inkvero/4d10715488/". */
declare const __INKVERO_ASSETS__: string;

declare module 'virtual:inkvero-docs' {
  export const viewer: import('./lib/readme').PackageDocs;
  export const editor: import('./lib/readme').PackageDocs;
  export const renderer: import('./lib/readme').RendererDocs;
}
