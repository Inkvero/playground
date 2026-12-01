// The site's routing, pages and developer drawers, with the PDF components replaced by light stand-ins.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { forwardRef, useImperativeHandle } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const viewerProps = vi.fn();
const editorProps = vi.fn();
const getPdf = vi.fn(async () => new Uint8Array(2048));

vi.mock('@inkvero/pdf-viewer', () => ({
  PdfViewer: forwardRef(function PdfViewer(props: Record<string, unknown>, ref) {
    viewerProps(props);
    useImperativeHandle(ref, () => ({
      goToPage: vi.fn(),
      setZoom: vi.fn(),
      search: vi.fn(async () => 3),
      print: vi.fn(),
      download: vi.fn(),
      getCurrentPage: () => 1,
      getPageCount: () => 4,
    }));
    return <div data-testid="pdf-viewer" data-file={String(props.file)} />;
  }),
}));
vi.mock('@inkvero/pdf-editor', () => ({
  PdfEditor: forwardRef(function PdfEditor(props: Record<string, unknown>, ref) {
    editorProps(props);
    useImperativeHandle(ref, () => ({ open: vi.fn(), getPdf, isDirty: () => false, undo: vi.fn(), redo: vi.fn() }));
    return <div data-testid="pdf-editor" data-file={String(props.file)} />;
  }),
}));
vi.mock('../src/lib/thumbnails', () => ({ thumbnail: () => new Promise(() => {}) }));

const { App } = await import('../src/App');
const { Router } = await import('../src/lib/router');

function renderAt(path: string) {
  window.history.replaceState(null, '', path);
  return render(<Router><App /></Router>);
}

beforeEach(() => {
  viewerProps.mockClear();
  editorProps.mockClear();
});

describe('routing', () => {
  it('renders the home page with a live viewer of the welcome brochure', async () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Open-source PDF viewer and editor');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/welcome.pdf');
    expect(document.title).toBe('Inkvero: open-source PDF viewer and editor for React');
    expect(screen.queryByTestId('pdf-editor')).toBeNull();
  });

  it('navigates with links without reloading and updates the title', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(within(screen.getAllByRole('navigation', { name: 'Main' })[0]!).getByRole('link', { name: 'Showroom' }));
    expect(window.location.pathname).toBe('/showroom');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sample PDFs to try Inkvero with' })).toBeTruthy();
    expect(document.title).toBe('Showroom · Inkvero');
    await user.click(screen.getByRole('link', { name: 'Edit “Order form”' }));
    expect(window.location.search).toBe('?doc=form');
    expect((await screen.findByTestId('pdf-editor')).getAttribute('data-file')).toBe('/samples/form.pdf');
  });

  it('unmounts the editor when leaving its route', async () => {
    const user = userEvent.setup();
    renderAt('/editor?doc=scan');
    expect(await screen.findByTestId('pdf-editor')).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Viewer' }));
    expect(await screen.findByTestId('pdf-viewer')).toBeTruthy();
    expect(screen.queryByTestId('pdf-editor')).toBeNull();
  });

  it('shows the 404 page for unknown paths', () => {
    renderAt('/no/such/page');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('This page does not exist');
    expect(document.title).toBe('Page not found · Inkvero');
  });

  it('falls back to the default sample for an unknown doc parameter', async () => {
    renderAt('/viewer?doc=unknown');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/welcome.pdf');
  });
});

describe('viewer page', () => {
  it('opens the chosen sample and logs the events the viewer emits', async () => {
    const user = userEvent.setup();
    renderAt('/viewer?doc=report');
    await screen.findByTestId('pdf-viewer');
    const props = viewerProps.mock.lastCall![0] as { file: string; onDocumentLoad: (i: object) => void; onPageChange: (p: number) => void };
    expect(props.file).toBe('/samples/report.pdf');
    await user.click(screen.getByRole('button', { name: /Developer panel/ }));
    act(() => {
      props.onDocumentLoad({ name: 'report.pdf', pageCount: 14 });
      props.onPageChange(5);
    });
    await user.click(screen.getByRole('tab', { name: /Events/ }));
    const log = screen.getByRole('list', { name: 'Event log' });
    expect(within(log).getByText('onDocumentLoad')).toBeTruthy();
    expect(within(log).getByText('onPageChange')).toBeTruthy();
    expect(within(log).getByText('5')).toBeTruthy();
  });

  it("offers the generated documents in the viewer's picker", async () => {
    const user = userEvent.setup();
    renderAt('/viewer');
    await screen.findByTestId('pdf-viewer');
    const group = screen.getByRole('group', { name: 'Made with the renderer' });
    expect(within(group).getByRole('option', { name: 'Letter with an address window' })).toBeTruthy();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Document' }), 'Letter with an address window');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/rendered-letter.pdf');
  });

  it('calls the handle and shows the result', async () => {
    const user = userEvent.setup();
    renderAt('/viewer');
    await screen.findByTestId('pdf-viewer');
    await user.click(screen.getByRole('button', { name: /Developer panel/ }));
    await user.type(screen.getByRole('searchbox', { name: 'Search text' }), 'browser');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('→ 3 matches')).toBeTruthy();
  });

  it('shows the JSX of the current configuration in the code drawer', async () => {
    const user = userEvent.setup();
    renderAt('/viewer?doc=slides');
    await screen.findByTestId('pdf-viewer');
    await user.click(screen.getByRole('button', { name: /Developer panel/ }));
    await user.click(screen.getByRole('tab', { name: 'Props' }));
    await user.click(screen.getByRole('switch', { name: 'Show the toolbar' }));
    await user.click(screen.getByRole('radio', { name: 'bookmarks' }));
    expect(viewerProps.mock.lastCall![0]).toMatchObject({ toolbar: false, sidebar: 'bookmarks' });
    await user.click(screen.getByRole('tab', { name: 'Code' }));
    const code = document.querySelector('pre code')!.textContent!;
    expect(code).toContain('file="/samples/slides.pdf"');
    expect(code).toContain('toolbar={false}');
    expect(code).toContain('sidebar="bookmarks"');
  });
});

describe('editor page', () => {
  it('lists things to try with the open sample', async () => {
    renderAt('/editor?doc=scan');
    await screen.findByTestId('pdf-editor');
    expect(screen.queryByRole('complementary', { name: /Try this/ })).toBeNull();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try this' }));
    expect(screen.getByRole('complementary', { name: /Try this/ }).textContent).toContain('Pages → Deskew');
  });

  it('switches features off and shows them in the code', async () => {
    const user = userEvent.setup();
    renderAt('/editor?doc=contract');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('switch', { name: /OCR/ }));
    await user.click(screen.getByRole('switch', { name: /Redaction/ }));
    expect(editorProps.mock.lastCall![0]).toMatchObject({ features: { ocr: false, redact: false } });
    await user.click(screen.getByRole('tab', { name: 'Code' }));
    expect(document.querySelector('pre code')!.textContent).toContain('features={{ ocr: false, redact: false }}');
  });

  it('calls getPdf() and shows the size, and reports onSave', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('button', { name: 'getPdf()' }));
    expect(getPdf).toHaveBeenCalled();
    expect((await screen.findAllByText(/2\.00 KB \(2,048 bytes\)/)).length).toBeGreaterThan(0);
    const { onSave } = editorProps.mock.lastCall![0] as { onSave: (b: Uint8Array, n: string) => Promise<void> };
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    await act(() => onSave(new Uint8Array(10), 'welcome.pdf'));
    expect((screen.getByRole('link', { name: /Save what onSave received/ })).getAttribute('download')).toBe('welcome.pdf');
  });
});
