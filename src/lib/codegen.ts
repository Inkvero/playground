// The JSX shown in the "Show code" drawers: the exact component call for the options picked on the page. Props
// that keep their default are left out, as a developer would write it.
import type { EditorFeatures } from '@inkvero/pdf-editor';
import type { SidebarView, ToolbarItem, ViewerZoom } from '@inkvero/pdf-viewer';

export const TOOLBAR_ITEMS: ToolbarItem[] = ['sidebar', 'pages', 'zoom', 'search', 'print', 'download'];
export const SIDEBAR_VIEWS: SidebarView[] = ['thumbnails', 'bookmarks', 'comments'];

export interface ViewerOptions {
  /** false hides the toolbar; otherwise the parts shown, in order (all = the default toolbar). */
  toolbar: false | ToolbarItem[];
  sidebar: false | SidebarView;
  initialZoom: ViewerZoom;
  initialPage: number;
}

export const DEFAULT_VIEWER_OPTIONS: ViewerOptions = {
  toolbar: [...TOOLBAR_ITEMS],
  sidebar: 'thumbnails',
  initialZoom: 'fit-width',
  initialPage: 1,
};

/** How the document is passed: a URL in the app, or a File the user picked. */
export type FileSource = { kind: 'url'; url: string } | { kind: 'file'; name: string };

const str = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const attrStr = (s: string) => (/["\\{}]/.test(s) ? `{${str(s)}}` : `"${s}"`);

function fileProp(src: FileSource): string {
  return src.kind === 'url' ? `file=${attrStr(src.url)}` : 'file={file}';
}

function component(lines: string[], wrapperHeight: string, propsSignature: string, body: string[]): string {
  return [
    ...lines,
    '',
    `export function ${propsSignature} {`,
    ...body.map((l) => '  ' + l),
    '  return (',
    `    <div style={{ height: ${wrapperHeight} }}>`,
    '__JSX__',
    '    </div>',
    '  );',
    '}',
  ].join('\n');
}

function jsx(name: string, props: string[], indent = '      '): string {
  if (!props.length) return `${indent}<${name} />`;
  return [`${indent}<${name}`, ...props.map((p) => `${indent}  ${p}`), `${indent}/>`].join('\n');
}

export function viewerCode(src: FileSource, o: ViewerOptions, opts: { handle?: boolean; events?: boolean } = {}): string {
  const props: string[] = [];
  if (opts.handle) props.push('ref={viewer}');
  props.push(fileProp(src));
  props.push('assets="/inkvero/"');
  if (o.toolbar === false) props.push('toolbar={false}');
  else if (o.toolbar.join() !== TOOLBAR_ITEMS.join()) props.push(`toolbar={[${o.toolbar.map(str).join(', ')}]}`);
  if (o.sidebar === false) props.push('sidebar={false}');
  else if (o.sidebar !== 'thumbnails') props.push(`sidebar="${o.sidebar}"`);
  if (o.initialZoom !== 'fit-width') props.push(typeof o.initialZoom === 'number' ? `initialZoom={${o.initialZoom}}` : `initialZoom="${o.initialZoom}"`);
  if (o.initialPage !== 1) props.push(`initialPage={${o.initialPage}}`);
  if (opts.events) {
    props.push('onDocumentLoad={(info) => console.log(info.name, info.pageCount, info.title)}');
    props.push('onPageChange={(page) => console.log(page)}');
  }
  const imports = [
    ...(opts.handle ? ["import { useRef } from 'react';", "import { PdfViewer, type PdfViewerHandle } from '@inkvero/pdf-viewer';"] : ["import { PdfViewer } from '@inkvero/pdf-viewer';"]),
    "import '@inkvero/pdf-viewer/style.css';",
  ];
  const sig = src.kind === 'file' ? 'Viewer({ file }: { file: File })' : 'Viewer()';
  const body = opts.handle ? ['const viewer = useRef<PdfViewerHandle>(null);', '// viewer.current?.goToPage(3); viewer.current?.setZoom(\'fit-page\'); await viewer.current?.search(\'word\');'] : [];
  return component(imports, '600', sig, body).replace('__JSX__', jsx('PdfViewer', props));
}

export const EDITOR_FEATURES: { key: keyof EditorFeatures; label: string; hint: string }[] = [
  { key: 'open', label: 'Open, new, add pages', hint: 'Open, New, Add pages, dropping files' },
  { key: 'print', label: 'Print', hint: 'Print button and Ctrl/⌘ P' },
  { key: 'ocr', label: 'OCR', hint: 'Pages tab: recognise text' },
  { key: 'sign', label: 'Certificate signatures', hint: 'Download signed… and the Signed chip' },
  { key: 'signature', label: 'Signature pictures', hint: 'Insert tab: Signature' },
  { key: 'redact', label: 'Redaction', hint: 'Insert tab: Redact' },
  { key: 'deskew', label: 'Deskew', hint: 'Pages tab: Deskew' },
  { key: 'decor', label: 'Headers, footers, watermark', hint: 'Pages tab' },
  { key: 'extract', label: 'Extract and split', hint: 'Pages tab: Extract' },
  { key: 'protect', label: 'Download with password', hint: 'Download menu' },
  { key: 'reduce', label: 'Reduced size', hint: 'Download menu' },
  { key: 'exportImages', label: 'Export as images', hint: 'Download menu' },
];

/** Only the switches that are off: every feature is on by default. */
export function disabledFeatures(f: EditorFeatures): EditorFeatures {
  const out: EditorFeatures = {};
  for (const { key } of EDITOR_FEATURES) if (f[key] === false) out[key] = false;
  return out;
}

export function editorCode(src: FileSource, features: EditorFeatures, opts: { onSave?: boolean; handle?: boolean } = {}): string {
  const off = disabledFeatures(features);
  const props: string[] = [];
  if (opts.handle) props.push('ref={editor}');
  props.push(fileProp(src));
  props.push('assets="/inkvero/"');
  const keys = Object.keys(off);
  if (keys.length) props.push(`features={{ ${keys.map((k) => `${k}: false`).join(', ')} }}`);
  if (opts.onSave) props.push('onSave={async (bytes, name) => { await upload(bytes, name); }}');
  const imports = [
    opts.handle ? "import { useRef } from 'react';" : '',
    opts.handle ? "import { PdfEditor, type PdfEditorHandle } from '@inkvero/pdf-editor';" : "import { PdfEditor } from '@inkvero/pdf-editor';",
    "import '@inkvero/pdf-editor/style.css';",
  ].filter(Boolean);
  const sig = src.kind === 'file' ? 'Editor({ file }: { file: File })' : 'Editor()';
  const body = opts.handle ? ['const editor = useRef<PdfEditorHandle>(null);', '// const bytes = await editor.current?.getPdf();'] : [];
  return component(imports, "'100vh'", sig, body).replace('__JSX__', jsx('PdfEditor', props));
}
