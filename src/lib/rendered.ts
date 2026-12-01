// The example documents the site shows, rendered to committed PDF files by `scripts/render-examples.ts`.

import manifest from '../generated/rendered.json';
import { EXAMPLE_IDS } from './examples';
import type { ExampleId } from './examples';

export { EXAMPLE_IDS };
export type { ExampleId };

export interface RenderedExample {
  id: ExampleId;
  title: string;
  /** URL of the served PDF. */
  file: string;
  /** Repository path of the example's source. */
  source: string;
  pages: number;
  bytes: number;
  sha256: string;
  renderer: string;
  /** The example's source text, shown on the page. */
  code: string;
}

export interface RenderedManifest {
  package: '@inkvero/pdf-renderer';
  version: string;
  renderer: string;
  examples: RenderedExample[];
}

export const RENDERED = manifest as RenderedManifest;

/** The example with this id; anything else gives the letter. */
export function getExample(id: string | null): RenderedExample {
  return RENDERED.examples.find((e) => e.id === id) ?? RENDERED.examples.find((e) => e.id === 'letter')!;
}

/** The standard line shown with every rendered document. */
export const PDFA_NOTE = 'PDF/A-2a, validated with veraPDF in this site’s CI';

/** What each example shows, in the wording of the library README's list of examples. */
export const EXAMPLE_POINTS: Record<ExampleId, string[]> = {
  letter: [
    'A two-page letter',
    'An address field for a window envelope',
    'A table of facts',
    'A QR code',
    'A footer with page numbers',
    'A summary in English on its own page',
  ],
  invoice: [
    'A three-page invoice',
    'A table that repeats its header row on every page',
    'Totals',
    'A payment box with a QR code',
  ],
  form: [
    'A one-page form',
    'Lines to write on',
    'Checkboxes',
    'A framed area',
    'Two signature lines',
  ],
};
