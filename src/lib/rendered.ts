// The example documents the site shows, rendered to committed PDF files by `scripts/render-examples.ts`.

import manifest from '../generated/rendered.json';

export type ExampleId = 'letter' | 'invoice' | 'form';

export const EXAMPLE_IDS: readonly ExampleId[] = ['letter', 'invoice', 'form'];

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
