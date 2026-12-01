// The site's routing, pages and developer drawers, with the PDF components replaced by light stand-ins.
import { act, cleanup, render, screen, within } from '@testing-library/react';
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
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Open-source PDF tools');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/welcome.pdf');
    expect(document.title).toBe('Inkvero: open-source PDF viewer, editor and renderer');
    expect(screen.queryByTestId('pdf-editor')).toBeNull();
  });

  it('presents three libraries on the home page', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Open-source PDF tools: view, edit, generate');
    for (const name of ['@inkvero/pdf-viewer', '@inkvero/pdf-editor', '@inkvero/pdf-renderer']) {
      expect(screen.getByRole('heading', { level: 3, name })).toBeTruthy();
    }
    expect(screen.getByRole('link', { name: 'See generated documents' }).getAttribute('href')).toBe('/renderer');
    for (const [name, href] of [['Try the viewer', '/viewer'], ['Try the editor', '/editor'], ['See what it makes', '/renderer']] as const) {
      const card = within(screen.getByRole('heading', { level: 3, name: name === 'Try the viewer' ? '@inkvero/pdf-viewer' : name === 'Try the editor' ? '@inkvero/pdf-editor' : '@inkvero/pdf-renderer' }).closest('article')!);
      expect(card.getByRole('link', { name }).getAttribute('href')).toBe(href);
    }
    expect(screen.getByRole('tablist', { name: 'Package' }).className).toContain('flex-wrap');
    await user.click(within(screen.getByRole('tablist', { name: 'Package' })).getByRole('tab', { name: '@inkvero/pdf-renderer' }));
    expect(screen.getByRole('tabpanel').textContent).toContain('npm install @inkvero/pdf-renderer');
    expect(screen.getByRole('link', { name: 'README' }).getAttribute('href')).toBe('https://github.com/Inkvero/pdf-renderer/blob/main/README.md');
    const privacy = screen.getByRole('heading', { level: 2, name: 'Your files stay on your device' }).closest('section')!;
    expect(privacy.textContent).toContain('static files');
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

  it('groups the showroom and links generated documents to their code', async () => {
    renderAt('/showroom');
    expect(await screen.findByRole('heading', { level: 2, name: 'Made with the renderer' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Samples for the viewer and editor' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'See the code of “Invoice over three pages”' }).getAttribute('href')).toBe('/renderer?example=invoice');
    expect(screen.getByRole('link', { name: 'Edit “Order form”' })).toBeTruthy();
    cleanup();
    renderAt('/');
    const group = await screen.findByRole('heading', { level: 3, name: 'Made with the renderer' });
    expect(within(group.parentElement as HTMLElement).getAllByRole('article')).toHaveLength(3);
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

  it('calls getPdf() and shows the size', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('button', { name: 'getPdf()' }));
    expect(getPdf).toHaveBeenCalled();
    expect((await screen.findAllByText(/2\.00 KB \(2,048 bytes\)/)).length).toBeGreaterThan(0);
  });

  it('lets the editor save a file by default: no onSave is passed', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    expect(editorProps.mock.lastCall![0]).not.toHaveProperty('onSave', expect.anything());
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    const demo = screen.getByRole('switch', { name: /Hand Download to onSave/ });
    expect(demo.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText(/Off: Download and Ctrl\/⌘ S save .*-edited\.pdf/)).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('');
    await user.click(screen.getByRole('tab', { name: 'Code' }));
    expect(document.querySelector('pre code')!.textContent).not.toContain('onSave');
  });

  it('hands Download to onSave when the demo is on, and shows the bytes next to the editor', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('switch', { name: /Hand Download to onSave/ }));
    expect(screen.getByText(/On: Download and Ctrl\/⌘ S call onSave with the bytes and save no file/)).toBeTruthy();
    const { onSave } = editorProps.mock.lastCall![0] as { onSave: (b: Uint8Array, n: string) => Promise<void> };
    expect(typeof onSave).toBe('function');
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    await act(() => onSave(new Uint8Array(10), 'welcome-edited.pdf'));
    // the Developer panel is closed: the notice is on the page, announced as a status
    await user.click(screen.getByRole('button', { name: 'Close developer' }));
    const notice = screen.getByRole('status');
    expect(notice.textContent).toContain('No file was saved');
    expect(notice.textContent).toContain('10 B');
    const link = within(notice).getByRole('link', { name: /Save welcome-edited\.pdf/ });
    expect(link.getAttribute('download')).toBe('welcome-edited.pdf');
    expect(link.getAttribute('href')).toBe('blob:test');
    await user.click(within(notice).getByRole('button', { name: 'Dismiss' }));
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('keeps the saved bytes in the Developer panel and clears the notice when the demo is switched off', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('switch', { name: /Hand Download to onSave/ }));
    const { onSave } = editorProps.mock.lastCall![0] as { onSave: (b: Uint8Array, n: string) => Promise<void> };
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    await act(() => onSave(new Uint8Array(10), 'welcome.pdf'));
    expect((screen.getByRole('link', { name: /Save what onSave received/ })).getAttribute('download')).toBe('welcome.pdf');
    await user.click(screen.getByRole('switch', { name: /Hand Download to onSave/ }));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(editorProps.mock.lastCall![0]).not.toHaveProperty('onSave', expect.anything());
  });

  it('drops the notice and the saved bytes when another document is opened', async () => {
    const user = userEvent.setup();
    renderAt('/editor?doc=report');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('switch', { name: /Hand Download to onSave/ }));
    const { onSave } = editorProps.mock.lastCall![0] as { onSave: (b: Uint8Array, n: string) => Promise<void> };
    URL.createObjectURL = vi.fn(() => 'blob:test');
    URL.revokeObjectURL = vi.fn();
    await act(() => onSave(new Uint8Array(10), 'report-edited.pdf'));
    expect(screen.getByRole('status').textContent).toContain('report-edited.pdf');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Document' }), 'Welcome to Inkvero');
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('link', { name: /Save what onSave received/ })).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });

  it('shows onSave in the code only when the demo is on', async () => {
    const user = userEvent.setup();
    renderAt('/editor');
    await screen.findByTestId('pdf-editor');
    await user.click(screen.getByRole('button', { name: /^Developer$/ }));
    await user.click(screen.getByRole('tab', { name: 'API' }));
    await user.click(screen.getByRole('switch', { name: /Hand Download to onSave/ }));
    await user.click(screen.getByRole('tab', { name: 'Code' }));
    expect(document.querySelector('pre code')!.textContent).toContain('onSave={');
  });
});

describe('renderer page', () => {
  it('shows the letter by default', async () => {
    renderAt('/renderer');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/rendered-letter.pdf');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Generate PDFs from code');
    expect(document.title).toBe('PDF renderer · Inkvero');
    expect(screen.getByRole('link', { name: 'Open in the editor' }).getAttribute('href')).toBe('/editor?doc=rendered-letter');
    expect(screen.getByRole('link', { name: 'Download PDF' }).getAttribute('download')).toBe('rendered-letter.pdf');
  });

  it('shows the code and the result of an example', async () => {
    const user = userEvent.setup();
    const { RENDERED } = await import('../src/lib/rendered');
    renderAt('/renderer?example=invoice');
    await screen.findByTestId('pdf-viewer');
    expect(screen.getByRole('region', { name: 'Live PDF viewer showing Invoice over three pages' })).toBeTruthy();
    expect(document.querySelector('pre code')!.textContent).toContain('export function invoice()');
    await user.click(screen.getByRole('tab', { name: 'Result' }));
    const panel = screen.getByRole('tabpanel');
    expect(within(panel).getByText(RENDERED.examples[1]!.sha256)).toBeTruthy();
    expect(within(panel).getByText('3')).toBeTruthy();
    expect(within(panel).getByText(RENDERED.renderer)).toBeTruthy();
  });

  it('falls back to the letter for an unknown example', async () => {
    renderAt('/renderer?example=nope');
    expect((await screen.findByTestId('pdf-viewer')).getAttribute('data-file')).toBe('/samples/rendered-letter.pdf');
    expect(window.location.search).toBe('?example=nope');
  });

  it('switches examples with the picker', async () => {
    const user = userEvent.setup();
    renderAt('/renderer');
    await screen.findByTestId('pdf-viewer');
    await user.selectOptions(screen.getByLabelText('Example'), 'Form with checkboxes');
    expect(window.location.search).toBe('?example=form');
    expect(screen.getByTestId('pdf-viewer').getAttribute('data-file')).toBe('/samples/rendered-form.pdf');
  });

  it('shows install and limits from the README', async () => {
    const { RENDERER_DOCS } = await import('../src/site');
    renderAt('/renderer');
    await screen.findByTestId('pdf-viewer');
    expect(screen.getByText('npm install @inkvero/pdf-renderer')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'All limits' }).getAttribute('href')).toBe(RENDERER_DOCS.limits);
  });
});

describe('header and footer', () => {
  it('lists the renderer in the navigation', () => {
    renderAt('/');
    const nav = screen.getAllByRole('navigation', { name: 'Main' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Renderer' }).getAttribute('href')).toBe('/renderer');
  });

  it('lists the renderer in the mobile menu', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(document.getElementById('mobile-nav')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const nav = document.getElementById('mobile-nav')!;
    expect(within(nav).getByRole('link', { name: 'Renderer' }).getAttribute('href')).toBe('/renderer');
  });

  it('links the renderer documentation from the footer', async () => {
    const { RENDERER_DOCS, RENDERER_REPO_URL } = await import('../src/site');
    renderAt('/');
    expect(screen.getByRole('link', { name: 'Renderer README' }).getAttribute('href')).toBe(RENDERER_DOCS.readme);
    expect(screen.getByRole('link', { name: 'Renderer limits' }).getAttribute('href')).toBe(RENDERER_DOCS.limits);
    expect(screen.getByRole('link', { name: 'Renderer on GitHub' }).getAttribute('href')).toBe(RENDERER_REPO_URL);
    const footer = document.querySelector('footer')!;
    expect(within(footer).getByRole('link', { name: 'Renderer' }).getAttribute('href')).toBe('/renderer');
    expect(footer.textContent).toContain('a Node library that writes PDF/A. The components run in the browser; files never leave the device.');
  });
});

describe('features page', () => {
  it('describes the renderer on the features page', async () => {
    const { RENDERER_DOCS } = await import('../src/site');
    renderAt('/features');
    const heading = await screen.findByRole('heading', { level: 2, name: 'Renderer' });
    const section = heading.closest('section')!;
    expect(section.id).toBe('renderer');
    expect(section.textContent).toContain('Node library');
    expect(within(section).getAllByRole('listitem').some((li) => li.textContent!.includes('No justified text'))).toBe(true);
    expect(within(section).getByRole('link', { name: 'See what it makes' }).getAttribute('href')).toBe('/renderer');
    expect(within(section).getByRole('link', { name: 'All limits' }).getAttribute('href')).toBe(RENDERER_DOCS.limits);
    expect(within(screen.getByRole('navigation', { name: 'Feature groups' })).getByRole('link', { name: 'Renderer' }).getAttribute('href')).toBe('#renderer');
    expect(screen.getByText(/The viewer and editor were verified in desktop Chrome/)).toBeTruthy();
    expect(screen.getByText(/Each card opens the sample that suits it/)).toBeTruthy();
  });
});

describe('developers page', () => {
  it('shows the renderer\'s options and errors', async () => {
    const { RENDERER_DOCS } = await import('../src/site');
    renderAt('/developers?package=renderer');
    const tab = await screen.findAllByRole('tab', { name: 'Renderer' });
    expect(tab.every((t) => t.getAttribute('aria-selected') === 'true')).toBe(true);
    const table = screen.getByRole('table', { name: 'Options of @inkvero/pdf-renderer' });
    expect(within(table).getByRole('rowheader', { name: 'fonts' })).toBeTruthy();
    expect(within(table).getByRole('rowheader', { name: 'timeoutMs' })).toBeTruthy();
    expect(screen.getByText('MISSING_GLYPH')).toBeTruthy();
    expect(screen.getByRole('link', { name: /error codes/i }).getAttribute('href')).toBe(RENDERER_DOCS.errors);
    expect(document.querySelector('#usage pre')!.textContent).toContain('render(');
    expect(screen.queryByText('Imperative handle')).toBeNull();
    expect(window.location.search).toBe('?package=renderer');
  });

  it('selects the viewer for an unknown package and still switches tabs', async () => {
    const user = userEvent.setup();
    renderAt('/developers?package=nope');
    const tabs = await screen.findAllByRole('tab', { name: 'Viewer' });
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    expect(window.location.search).toBe('?package=nope');
    await user.click(screen.getAllByRole('tab', { name: 'Editor' })[0]!);
    expect(screen.getAllByRole('tab', { name: 'Editor' })[0]!.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText('Imperative handle')).toBeTruthy();
    await user.click(screen.getAllByRole('tab', { name: 'Renderer' })[0]!);
    expect(screen.queryByText('Imperative handle')).toBeNull();
  });
});

describe('developers page parameter', () => {
  it('forgets a picked tab when the parameter changes', async () => {
    const user = userEvent.setup();
    const { useRouter } = await import('../src/lib/useRouter');
    let go: (to: string) => void = () => {};
    function Spy() { go = useRouter().navigate; return null; }
    window.history.replaceState(null, '', '/developers');
    render(<Router><Spy /><App /></Router>);
    await user.click((await screen.findAllByRole('tab', { name: 'Renderer' }))[0]!);
    expect(screen.getAllByRole('tab', { name: 'Renderer' })[0]!.getAttribute('aria-selected')).toBe('true');
    act(() => go('/developers?package=editor'));
    expect(screen.getAllByRole('tab', { name: 'Editor' })[0]!.getAttribute('aria-selected')).toBe('true');
    act(() => go('/developers'));
    expect(screen.getAllByRole('tab', { name: 'Viewer' })[0]!.getAttribute('aria-selected')).toBe('true');
  });


  it('follows the package parameter after a tab was picked', async () => {
    const user = userEvent.setup();
    const { useRouter } = await import('../src/lib/useRouter');
    let go: (to: string) => void = () => {};
    function Spy() { go = useRouter().navigate; return null; }
    window.history.replaceState(null, '', '/developers?package=renderer');
    render(<Router><Spy /><App /></Router>);
    await user.click((await screen.findAllByRole('tab', { name: 'Editor' }))[0]!);
    expect(screen.getAllByRole('tab', { name: 'Editor' })[0]!.getAttribute('aria-selected')).toBe('true');
    act(() => go('/developers?package=viewer'));
    expect(screen.getAllByRole('tab', { name: 'Viewer' })[0]!.getAttribute('aria-selected')).toBe('true');
  });
});
