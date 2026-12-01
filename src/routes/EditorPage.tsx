// The editor route. This module (and with it @inkvero/pdf-editor, pdf-lib and the editor's styles) is a chunk of its
// own, loaded only here. Only one <PdfEditor> may be mounted per page: it lives on this route alone and unmounts
// when the visitor navigates away.
import { PdfEditor, type EditorFeatures, type PdfEditorHandle } from '@inkvero/pdf-editor';
import '@inkvero/pdf-editor/style.css';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { CodeBlock } from '../components/CodeBlock';
import { DropOverlay, OpenFileButton } from '../components/FileOpen';
import { Code, Lightbulb } from '../components/icons';
import { DocPicker, Log, PanelSection, SidePanel, Switch, type DocChoice } from '../components/Playground';
import { useLog, useWide } from '../lib/hooks';
import { useFileDrop } from '../lib/useFileDrop';
import { Tabs } from '../components/Tabs';
import { ASSETS } from '../lib/assets';
import { EDITOR_FEATURES, editorCode, type FileSource } from '../lib/codegen';
import { formatBytes } from '../lib/format';
import { takeHandOff } from '../lib/handoff';
import { Link } from '../lib/router';
import { useRouter, useSearchParam } from '../lib/useRouter';
import { DEFAULT_SAMPLE, getSample, sampleFileName, sampleUrl, type Sample, type SampleId } from '../lib/samples';
import { tabPanelProps } from '../lib/tabs';

type DevTab = 'features' | 'api' | 'code';

const OWN_FILE_TIPS = [
  'Choose Edit text and click a line: it becomes a text box in the document’s own font.',
  'Ctrl+H opens find and replace across the whole document.',
  'Drag thumbnails in the side panel to reorder pages.',
  'Download ▾ lists the other ways to save: with a password, signed, reduced in size, as images.',
];

export default function EditorPage() {
  const { navigate } = useRouter();
  const docParam = useSearchParam('doc');
  const [own, setOwn] = useState<File | null>(() => takeHandOff());
  const sampleId: SampleId = getSample(docParam)?.id ?? DEFAULT_SAMPLE;
  const sample = getSample(sampleId)!;
  const choice: DocChoice = own ? { kind: 'file', file: own } : { kind: 'sample', id: sampleId };

  const wide = useWide();
  const [guide, setGuide] = useState<boolean>(() => window.matchMedia?.('(min-width: 1280px)').matches ?? true);
  const [dev, setDev] = useState(false);
  const [tab, setTab] = useState<DevTab>('features');
  const [features, setFeatures] = useState<EditorFeatures>({});
  const [useOnSave, setUseOnSave] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState<DocChoice | null>(null);
  const editor = useRef<PdfEditorHandle>(null);
  const log = useLog();
  const [savedFor, setSaved] = useState<{ url: string; name: string; size: number; doc: string } | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);

  const file = own ?? sampleUrl(sampleId);
  const docKey = own ? `file:${own.name}:${own.size}:${own.lastModified}` : `sample:${sampleId}`;
  // what onSave received belongs to the document it was saved from
  const saved = savedFor && savedFor.doc === docKey ? savedFor : null;
  const src: FileSource = own ? { kind: 'file', name: own.name } : { kind: 'url', url: sampleUrl(sampleId) };

  /** Open another document, asking first (inline) when there are unsaved changes. */
  const request = useCallback((next: DocChoice, force = false) => {
    if (!force && editor.current?.isDirty()) {
      setPending(next);
      return;
    }
    setPending(null);
    setSaved(null);
    setNoticeOpen(false);
    if (next.kind === 'file') setOwn(next.file);
    else {
      setOwn(null);
      navigate(`/editor?doc=${next.id}`, { replace: true });
    }
  }, [navigate]);
  const openFile = useCallback((f: File) => request({ kind: 'file', file: f }), [request]);
  const drop = useFileDrop(openFile);

  const addLog = log.add;
  const onSave = useCallback(async (bytes: Uint8Array, name: string) => {
    addLog('event', 'onSave', `${name}, ${formatBytes(bytes.length)} (${bytes.length.toLocaleString('en-GB')} bytes)`);
    setNoticeOpen(true);
    setSaved({ url: URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' })), name, size: bytes.length, doc: docKey });
  }, [addLog, docKey]);
  useEffect(() => () => { if (savedFor) URL.revokeObjectURL(savedFor.url); }, [savedFor]);
  const setDemo = useCallback((on: boolean) => {
    setUseOnSave(on);
    if (!on) { setSaved(null); setNoticeOpen(false); }
  }, []);

  const onChange = useCallback((d: boolean) => {
    setDirty(d);
    addLog('event', 'onChange', `dirty: ${d}`);
  }, [addLog]);
  const onDocumentLoad = useCallback((info: { name: string; pageCount: number }) => addLog('event', 'onDocumentLoad', JSON.stringify(info)), [addLog]);
  const onError = useCallback((e: Error) => addLog('error', 'onError', e.message), [addLog]);

  const tips = own ? OWN_FILE_TIPS : sample.editorTips;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-white px-4 py-2 sm:px-5">
        <DocPicker value={choice} onSample={(id) => request({ kind: 'sample', id })} />
        <OpenFileButton onFile={openFile} compact />
        <div className="ml-auto flex items-center gap-2">
          {dirty && <span className="hidden items-center gap-1.5 text-xs font-medium text-muted sm:flex"><span className="h-2 w-2 rounded-full bg-highlight" aria-hidden="true" />Unsaved changes</span>}
          <button type="button" className="btn btn-ghost btn-sm" aria-expanded={guide} aria-controls="editor-guide" onClick={() => setGuide((v) => !v)}>
            <Lightbulb width={16} height={16} /> Try this
          </button>
          <button type="button" className="btn btn-secondary btn-sm" aria-expanded={dev} aria-controls="editor-dev" onClick={() => setDev((v) => !v)}>
            <Code width={16} height={16} /> Developer
          </button>
        </div>
      </div>
      <div role="status">
        {useOnSave && saved && noticeOpen && (
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-brand-soft px-5 py-2 text-sm text-brand-ink">
            <span>
              No file was saved: this page received {formatBytes(saved.size)} through <code className="font-mono text-[0.9em]">onSave</code> instead.
            </span>
            <span className="ml-auto flex gap-2">
              <a className="btn btn-primary btn-sm" href={saved.url} download={saved.name}>Save {saved.name}</a>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNoticeOpen(false)}>Dismiss</button>
            </span>
          </div>
        )}
      </div>
      {pending && (
        <div role="alert" className="flex shrink-0 flex-wrap items-center gap-3 border-b border-[#fde68a] bg-[#fffbeb] px-5 py-2 text-sm text-[#713f12]">
          <span>The open document has unsaved changes. Open {pending.kind === 'file' ? `“${pending.file.name}”` : `“${getSample(pending.id)?.title}”`} anyway?</span>
          <span className="ml-auto flex gap-2">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPending(null)}>Keep editing</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => request(pending, true)}>Discard and open</button>
          </span>
        </div>
      )}
      <div className="relative flex min-h-0 flex-1">
        {guide && (
          <SidePanel id="editor-guide" title={own ? 'Try this' : `Try this with “${sample.title}”`} side="left" onClose={() => setGuide(false)} width="lg:w-[19rem]">
            <Guide tips={tips} sample={own ? null : sample} />
          </SidePanel>
        )}
        <div className="relative min-w-0 flex-1" {...drop.props}>
          <PdfEditor
            ref={editor}
            className="pg-brand"
            file={file}
            fileName={own ? undefined : sampleFileName(sampleId)}
            assets={ASSETS}
            features={features}
            onSave={useOnSave ? onSave : undefined}
            onChange={onChange}
            onDocumentLoad={onDocumentLoad}
            onError={onError}
          />
          <DropOverlay show={drop.over} />
        </div>
        {dev && (
          <SidePanel id="editor-dev" title="Developer" side="right" onClose={() => setDev(false)}>
            <div className="border-b border-line px-4 py-3">
              <Tabs
                idBase="ep"
                label="Developer"
                value={tab}
                onChange={(v) => setTab(v as DevTab)}
                className="w-full [&>button]:flex-1"
                tabs={[{ id: 'features', label: 'Features' }, { id: 'api', label: 'API' }, { id: 'code', label: 'Code' }]}
              />
            </div>
            <div {...tabPanelProps('ep', tab)} className="outline-none">
              {tab === 'features' && (
                <PanelSection title="features={…}" aside={<button type="button" className="text-xs font-semibold text-brand-deep hover:underline" onClick={() => setFeatures({})}>All on</button>}>
                  <p className="mb-2 text-xs leading-5 text-subtle">Switch off entry points of the editor. Everything is on by default.</p>
                  {EDITOR_FEATURES.map((f) => (
                    <Switch key={f.key} label={f.label} hint={f.hint} checked={features[f.key] !== false} onChange={(on) => setFeatures((cur) => ({ ...cur, [f.key]: on ? undefined : false }))} />
                  ))}
                </PanelSection>
              )}
              {tab === 'api' && (
                <ApiPanel editor={editor} log={log} useOnSave={useOnSave} setUseOnSave={setDemo} saved={saved} />
              )}
              {tab === 'code' && (
                <PanelSection title="JSX for this configuration">
                  <CodeBlock title="Editor.tsx" code={editorCode(src, features, { onSave: useOnSave, handle: true })} />
                  <p className="mt-3 text-xs leading-5 text-subtle">
                    Only one <code>&lt;PdfEditor&gt;</code> can be mounted per page. This site mounts it on this route only.
                  </p>
                </PanelSection>
              )}
            </div>
          </SidePanel>
        )}
        {!wide && (guide || dev) && (
          <button type="button" aria-label="Close the panel" className="absolute inset-0 z-20 bg-ink/20" onClick={() => { setGuide(false); setDev(false); }} />
        )}
      </div>
    </div>
  );
}

function Guide({ tips, sample }: { tips: string[]; sample: Sample | null }) {
  return (
    <div className="px-4 py-4">
      {sample && <p className="text-sm leading-6 text-muted">{sample.summary}</p>}
      <ol className="mt-4 space-y-3">
        {tips.map((t, i) => (
          <li key={t} className="flex gap-3 text-sm leading-6 text-ink">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-ink">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 rounded-xl bg-surface/70 p-3 text-xs leading-5 text-muted">
        Everything happens in this tab. While there are unsaved changes, a recovery copy is kept in this browser and offered
        again after a reload; it is deleted when you download or discard.
      </div>
      <p className="mt-4 text-xs text-subtle">
        Other documents: <Link className="link" to="/showroom">Showroom</Link>
      </p>
    </div>
  );
}

function ApiPanel({ editor, log, useOnSave, setUseOnSave, saved }: {
  editor: RefObject<PdfEditorHandle | null>;
  log: ReturnType<typeof useLog>;
  useOnSave: boolean;
  setUseOnSave: (v: boolean) => void;
  saved: { url: string; name: string; size: number } | null;
}) {
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState<{ size: number; ms: number } | null>(null);
  const getPdf = async () => {
    const ed = editor.current;
    if (!ed) return;
    setBusy(true);
    const t = performance.now();
    try {
      const bytes = await ed.getPdf();
      const ms = Math.round(performance.now() - t);
      setPdf({ size: bytes.length, ms });
      log.add('call', 'await getPdf()', `→ Uint8Array, ${formatBytes(bytes.length)} (${bytes.length.toLocaleString('en-GB')} bytes) in ${ms} ms`);
    } catch (e) {
      log.add('error', 'getPdf()', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PanelSection title="Handle">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={getPdf}>{busy ? 'Saving…' : 'getPdf()'}</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => log.add('call', 'isDirty()', `→ ${editor.current?.isDirty() ?? false}`)}>isDirty()</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { editor.current?.undo(); log.add('call', 'undo()'); }}>undo()</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { editor.current?.redo(); log.add('call', 'redo()'); }}>redo()</button>
        </div>
        {pdf && (
          <p className="mt-3 rounded-lg bg-navy px-3 py-2 font-mono text-xs leading-5 text-slate-100">
            await editor.current.getPdf()
            <span className="block text-[#a5f3fc]">→ {formatBytes(pdf.size)} ({pdf.size.toLocaleString('en-GB')} bytes), {pdf.ms} ms</span>
          </p>
        )}
      </PanelSection>
      <PanelSection title="onSave">
        <Switch
          label="Hand Download to onSave"
          hint={useOnSave
            ? 'On: Download and Ctrl/⌘ S call onSave with the bytes and save no file'
            : 'Off: Download and Ctrl/⌘ S save a <name>-edited.pdf file in the browser'}
          checked={useOnSave}
          onChange={setUseOnSave}
        />
        {useOnSave && (
          <p className="mt-2 text-xs leading-5 text-subtle">
            Press Download in the editor. In your app, onSave would store the bytes; here they stay in the tab, and a notice above the editor lets you save them, and so does the link below.
          </p>
        )}
        {saved && (
          <a className="btn btn-secondary btn-sm mt-3" href={saved.url} download={saved.name}>
            Save what onSave received ({formatBytes(saved.size)})
          </a>
        )}
      </PanelSection>
      <PanelSection title="Events" aside={log.entries.length ? <button type="button" className="text-xs font-semibold text-brand-deep hover:underline" onClick={log.clear}>Clear</button> : null}>
        <Log entries={log.entries} empty="onDocumentLoad, onChange, onSave and onError appear here." />
      </PanelSection>
    </>
  );
}
