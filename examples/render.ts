// Copyright 2026 The Inkvero Authors
// SPDX-License-Identifier: Apache-2.0

// Renders one of the site's example documents with the installed renderer. Used by the build script and the
// tests only; the browser bundle never imports it.

import { render } from '@inkvero/pdf-renderer';
import type { FontInput, RenderResult } from '@inkvero/pdf-renderer';
import type { ExampleId } from '../src/lib/rendered.ts';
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
