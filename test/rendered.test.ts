// @vitest-environment node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { version } from '@inkvero/pdf-renderer';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import { renderExample, renderOutputs } from '../examples/render.ts';
import type { RenderedManifest } from '../src/lib/rendered.ts';

const root = (p: string) => fileURLToPath(new URL(`../${p}`, import.meta.url));

describe('example documents', () => {
  it('the example script loads in plain Node', () => {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', "await import('./examples/render.ts')"], {
      cwd: root(''),
      encoding: 'utf8',
    });
    expect(r.status, r.stderr).toBe(0);
  }, 60_000);

  it('renders each example with the pinned renderer', async () => {
    expect((await renderExample('letter')).pageCount).toBe(2);
    expect((await renderExample('invoice')).pageCount).toBe(3);
    expect((await renderExample('form')).pageCount).toBe(1);

    const pin = pkg.devDependencies['@inkvero/pdf-renderer'];
    expect(pin).toBe(version);
    const first = await renderExample('invoice');
    const second = await renderExample('invoice');
    expect(first.renderer).toBe(`inkvero-pdf-renderer ${pin} a-2a`);
    expect(second.sha256).toBe(first.sha256);
  }, 60_000);

  it('committed outputs are what the script writes', async () => {
    for (const o of await renderOutputs()) {
      expect(Buffer.compare(readFileSync(root(o.path)), o.data), `${o.path} is stale: run npm run examples`).toBe(0);
    }
  }, 60_000);

  it('manifest describes the served files', async () => {
    const m = JSON.parse(readFileSync(root('src/generated/rendered.json'), 'utf8')) as RenderedManifest;
    expect(m.examples.map((e) => e.id)).toEqual(['letter', 'invoice', 'form']);
    for (const e of m.examples) {
      expect(e.code).toBe(readFileSync(root(e.source), 'utf8'));
      const bytes = readFileSync(root(`public${e.file}`));
      expect(e.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(e.sha256).toBe(createHash('sha256').update(bytes).digest('hex'));
      expect(e.bytes).toBe(bytes.length);
      expect((await PDFDocument.load(bytes, { updateMetadata: false })).getProducer()).toBe(e.renderer);
    }
  }, 60_000);
});
