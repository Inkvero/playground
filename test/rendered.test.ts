// @vitest-environment node
import { version } from '@inkvero/pdf-renderer';
import { describe, expect, it } from 'vitest';
import pkg from '../package.json' with { type: 'json' };
import { renderExample } from '../examples/render.ts';

describe('example documents', () => {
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
});
