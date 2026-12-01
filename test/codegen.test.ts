import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEWER_OPTIONS, disabledFeatures, editorCode, viewerCode } from '../src/lib/codegen';

const url = { kind: 'url', url: '/samples/welcome.pdf' } as const;

describe('viewer code', () => {
  it('leaves out props that keep their default', () => {
    const code = viewerCode(url, DEFAULT_VIEWER_OPTIONS);
    expect(code).toContain('<PdfViewer\n        file="/samples/welcome.pdf"\n        assets="/inkvero/"\n      />');
    expect(code).not.toMatch(/toolbar|sidebar|initialZoom|initialPage/);
    expect(code).toContain("import '@inkvero/pdf-viewer/style.css';");
  });

  it('writes the options that differ', () => {
    const code = viewerCode(url, { toolbar: ['pages', 'search'], sidebar: 'bookmarks', initialZoom: 1, initialPage: 3 });
    expect(code).toContain("toolbar={['pages', 'search']}");
    expect(code).toContain('sidebar="bookmarks"');
    expect(code).toContain('initialZoom={1}');
    expect(code).toContain('initialPage={3}');
    expect(viewerCode(url, { ...DEFAULT_VIEWER_OPTIONS, toolbar: false, sidebar: false, initialZoom: 'fit-page' })).toMatch(/toolbar=\{false\}[\s\S]*sidebar=\{false\}[\s\S]*initialZoom="fit-page"/);
  });

  it('passes a picked file as a prop and adds the handle and events on request', () => {
    const code = viewerCode({ kind: 'file', name: 'mine.pdf' }, DEFAULT_VIEWER_OPTIONS, { handle: true, events: true });
    expect(code).toContain('export function Viewer({ file }: { file: File })');
    expect(code).toContain('file={file}');
    expect(code).toContain('ref={viewer}');
    expect(code).toContain('useRef<PdfViewerHandle>(null)');
    expect(code).toContain('onPageChange={(page) => console.log(page)}');
  });
});

describe('editor code', () => {
  it('lists only the features that are switched off', () => {
    expect(disabledFeatures({ ocr: false, sign: true, redact: undefined })).toEqual({ ocr: false });
    const code = editorCode(url, { ocr: false, deskew: false });
    expect(code).toContain('features={{ ocr: false, deskew: false }}');
    expect(editorCode(url, {})).not.toContain('features=');
  });

  it('leaves onSave out unless asked for', () => {
    expect(editorCode(url, {}, { handle: true })).not.toContain('onSave');
    expect(editorCode(url, {})).not.toContain('onSave');
  });

  it('adds onSave and the handle on request', () => {
    const code = editorCode(url, {}, { onSave: true, handle: true });
    expect(code).toContain('onSave={async (bytes, name) => { await upload(bytes, name); }}');
    expect(code).toContain('ref={editor}');
    expect(code).toContain("height: '100vh'");
  });
});
