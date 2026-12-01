// Copyright 2026 The Inkvero Authors
// SPDX-License-Identifier: Apache-2.0

// Renders one of the site's example documents with the installed renderer. Used by the build script and the
// tests only; the browser bundle never imports it.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { render, version } from '@inkvero/pdf-renderer';
import type { FontInput, RenderResult } from '@inkvero/pdf-renderer';
import { EXAMPLE_IDS } from '../src/lib/examples.ts';
import type { ExampleId } from '../src/lib/examples.ts';
import type { RenderedManifest } from '../src/lib/rendered.ts';
import { loadFonts } from './files.ts';
import type { Example } from './files.ts';
import { form } from './form.ts';
import { invoice } from './invoice.ts';
import { letter } from './letter.ts';

export const EXAMPLES: Record<ExampleId, () => Example> = { letter, invoice, form };

let fonts: FontInput[] | undefined;

/** Renders an example. The fonts are read once per process. */
export function renderExample(id: ExampleId): Promise<RenderResult> {
  fonts ??= loadFonts();
  const { document, assets } = EXAMPLES[id]();
  return render(document, { fonts, assets });
}

/** A file the script writes: `path` is relative to the repository root. */
export interface Output {
  path: string;
  data: Uint8Array;
}

const root = new URL('../', import.meta.url);

/** Describes the rendered documents for the pages that show them. */
export function manifestOf(results: Record<ExampleId, RenderResult>): RenderedManifest {
  return {
    package: '@inkvero/pdf-renderer',
    version,
    renderer: results.letter.renderer,
    examples: EXAMPLE_IDS.map((id) => {
      const r = results[id];
      const source = `examples/${id}.ts`;
      return {
        id,
        title: EXAMPLES[id]().document.meta.title,
        file: `/samples/rendered-${id}.pdf`,
        source,
        pages: r.pageCount,
        bytes: r.pdf.length,
        sha256: r.sha256,
        renderer: r.renderer,
        code: readFileSync(fileURLToPath(new URL(source, root)), 'utf8'),
      };
    }),
  };
}

/** Everything `npm run examples` writes: the three PDFs and the manifest. */
export async function renderOutputs(): Promise<Output[]> {
  const results = {} as Record<ExampleId, RenderResult>;
  for (const id of EXAMPLE_IDS) results[id] = await renderExample(id);
  const manifest = `${JSON.stringify(manifestOf(results), null, 2)}\n`;
  return [
    ...EXAMPLE_IDS.map((id) => ({ path: `public/samples/rendered-${id}.pdf`, data: results[id].pdf })),
    { path: 'src/generated/rendered.json', data: new TextEncoder().encode(manifest) },
  ];
}
