// @vitest-environment node
import { existsSync, readFileSync, statSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { getSample, SAMPLES, sampleUrl } from '../src/lib/samples';

const file = (url: string) => new URL(`../public${url}`, import.meta.url);

describe('sample registry', () => {
  it('has unique ids and something to try with every sample', () => {
    expect(new Set(SAMPLES.map((s) => s.id)).size).toBe(SAMPLES.length);
    for (const s of SAMPLES) {
      expect(s.editorTips.length, s.id).toBeGreaterThan(0);
      expect(s.viewerTips.length, s.id).toBeGreaterThan(0);
      expect(s.shows.length, s.id).toBeGreaterThan(0);
    }
  });

  it('finds samples by id and rejects unknown ones', () => {
    expect(getSample('form')?.title).toBe('Order form');
    expect(getSample('nope')).toBeUndefined();
    expect(getSample(null)).toBeUndefined();
  });

  it.each(SAMPLES.map((s) => [s.id, s] as const))('%s.pdf exists, is small and matches its entry', async (_, s) => {
    const path = file(sampleUrl(s.id));
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeLessThan(200 * 1024);
    const doc = await PDFDocument.load(readFileSync(path));
    expect(doc.getPageCount()).toBe(s.pages);
    const { width, height } = doc.getPage(0).getSize();
    expect(width).toBeCloseTo(s.width, 1);
    expect(height).toBeCloseTo(s.height, 1);
  });

  it('gives the form sample its standard calculations', async () => {
    const doc = await PDFDocument.load(readFileSync(file(sampleUrl('form'))));
    const names = doc.getForm().getFields().map((f) => f.getName());
    expect(names).toEqual(expect.arrayContaining(['qty1', 'total1', 'subtotal', 'discount', 'grand', 'delivery', 'order.colour']));
    expect(doc.getForm().acroForm.dict.toString()).toContain('/CO');
  });
});
