// Renders the example documents with the pinned renderer and writes the PDFs and the manifest the site reads.
// Run it with `npm run examples`.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderOutputs } from '../examples/render.ts';
import type { RenderedManifest } from '../src/lib/rendered.ts';

const root = new URL('../', import.meta.url);
const outputs = await renderOutputs();
const manifestOutput = outputs.find((o) => o.path.endsWith('.json'));
const manifest = JSON.parse(new TextDecoder().decode(manifestOutput?.data)) as RenderedManifest;

for (const o of outputs) {
  const file = fileURLToPath(new URL(o.path, root));
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, o.data);
  const example = manifest.examples.find((x) => o.path === `public${x.file}`);
  console.log(example ? `${o.path}  ${example.pages}  sha256 ${example.sha256}` : o.path);
}
