import { PdfViewer, type PdfViewerHandle, type SidebarView, type ToolbarItem, type ViewerZoom } from '@inkvero/pdf-viewer';
import '@inkvero/pdf-viewer/style.css';
import { useCallback, useId, useRef, useState, type RefObject } from 'react';
import { CodeBlock } from '../components/CodeBlock';
import { DropOverlay, OpenFileButton } from '../components/FileOpen';
import { Code, Lightbulb } from '../components/icons';
import { DocPicker, Log, PanelSection, SidePanel, Switch, type DocChoice } from '../components/Playground';
import { useLog, useWide } from '../lib/hooks';
import { useFileDrop } from '../lib/useFileDrop';
import { Tabs } from '../components/Tabs';
import { ASSETS } from '../lib/assets';
import { DEFAULT_VIEWER_OPTIONS, SIDEBAR_VIEWS, TOOLBAR_ITEMS, viewerCode, type FileSource, type ViewerOptions } from '../lib/codegen';
import { Link } from '../lib/router';
import { useRouter, useSearchParam } from '../lib/useRouter';
import { handOff } from '../lib/handoff';
import { DEFAULT_SAMPLE, getSample, sampleUrl, type SampleId } from '../lib/samples';
import { tabPanelProps } from '../lib/tabs';

type PanelTab = 'api' | 'events' | 'options' | 'code';

const ZOOMS: { label: string; value: ViewerZoom }[] = [
  { label: 'Fit width', value: 'fit-width' },
  { label: 'Fit page', value: 'fit-page' },
  { label: '50%', value: 0.5 },
  { label: '100%', value: 1 },
  { label: '200%', value: 2 },
];

export default function ViewerPage() {
  const { navigate } = useRouter();
  const docParam = useSearchParam('doc');
  const [own, setOwn] = useState<File | null>(null);
  const sampleId: SampleId = getSample(docParam)?.id ?? DEFAULT_SAMPLE;
  const choice: DocChoice = own ? { kind: 'file', file: own } : { kind: 'sample', id: sampleId };
  const sample = getSample(sampleId)!;

  const wide = useWide();
  const [panel, setPanel] = useState<boolean>(() => window.matchMedia?.('(min-width: 1024px)').matches ?? true);
  const [tab, setTab] = useState<PanelTab>('api');
  // on a phone the thumbnails would take most of the width: start with the sidebar closed there
  const [options, setOptions] = useState<ViewerOptions>(() => (window.matchMedia?.('(min-width: 768px)').matches ?? true ? DEFAULT_VIEWER_OPTIONS : { ...DEFAULT_VIEWER_OPTIONS, sidebar: false }));
  const viewer = useRef<PdfViewerHandle>(null);
  const log = useLog();
  const [info, setInfo] = useState<{ pageCount: number; page: number } | null>(null);

  const openSample = (id: SampleId) => {
    setOwn(null);
    setInfo(null);
    navigate(`/viewer?doc=${id}`, { replace: true });
  };
  const openFile = useCallback((f: File) => {
    setOwn(f);
    setInfo(null);
  }, []);
  const drop = useFileDrop(openFile);

  const file = own ?? sampleUrl(sampleId);
  const src: FileSource = own ? { kind: 'file', name: own.name } : { kind: 'url', url: sampleUrl(sampleId) };
  // options that only apply when the viewer starts: changing them mounts a new viewer
  const key = JSON.stringify(options);

  const addLog = log.add;
  const onDocumentLoad = useCallback((d: { name: string; pageCount: number; title?: string }) => {
    addLog('event', 'onDocumentLoad', JSON.stringify(d));
    setInfo({ pageCount: d.pageCount, page: 1 });
  }, [addLog]);
  const onPageChange = useCallback((page: number) => {
    addLog('event', 'onPageChange', String(page));
    setInfo((i) => (i ? { ...i, page } : i));
  }, [addLog]);
  const onError = useCallback((e: Error) => addLog('error', 'onError', e.message), [addLog]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-white px-4 py-2 sm:px-5">
        <DocPicker value={choice} onSample={openSample} />
        <OpenFileButton onFile={openFile} compact />
        <div className="ml-auto flex items-center gap-2">
          <Link to={own ? '/editor' : `/editor?doc=${sampleId}`} onClick={() => own && handOff(own)} className="btn btn-ghost btn-sm hidden sm:inline-flex">Open in the editor</Link>
          <button type="button" className="btn btn-secondary btn-sm" aria-expanded={panel} aria-controls="viewer-dev" onClick={() => setPanel((v) => !v)}>
            <Code width={16} height={16} /> Developer panel
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1" {...drop.props}>
          <PdfViewer
            key={key}
            ref={viewer}
            className="pg-brand"
            file={file}
            assets={ASSETS}
            toolbar={options.toolbar}
            sidebar={options.sidebar}
            initialZoom={options.initialZoom}
            initialPage={options.initialPage}
            onDocumentLoad={onDocumentLoad}
            onPageChange={onPageChange}
            onError={onError}
          />
          <DropOverlay show={drop.over} />
        </div>
        {panel && (
          <SidePanel id="viewer-dev" title="Developer panel" side="right" onClose={() => setPanel(false)}>
            <div className="border-b border-line px-4 py-3">
              <Tabs
                idBase="vp"
                label="Developer panel"
                value={tab}
                onChange={(v) => setTab(v as PanelTab)}
                className="w-full [&>button]:flex-1"
                tabs={[{ id: 'api', label: 'API' }, { id: 'events', label: `Events${log.entries.length ? ` ${Math.min(log.entries.length, 99)}` : ''}` }, { id: 'options', label: 'Props' }, { id: 'code', label: 'Code' }]}
              />
            </div>
            <div {...tabPanelProps('vp', tab)} className="outline-none">
              {tab === 'api' && <ApiPanel viewer={viewer} log={log.add} info={info} />}
              {tab === 'events' && (
                <PanelSection title="Events" aside={log.entries.length ? <button type="button" className="text-xs font-semibold text-brand-deep hover:underline" onClick={log.clear}>Clear</button> : null}>
                  <p className="mb-3 text-xs leading-5 text-subtle">What the viewer reports through <code>onDocumentLoad</code>, <code>onPageChange</code> and <code>onError</code>, and the calls made from the API tab.</p>
                  <Log entries={log.entries} empty="Nothing yet. Scroll the document or switch to another one." />
                </PanelSection>
              )}
              {tab === 'options' && <OptionsPanel options={options} setOptions={setOptions} pageCount={own ? undefined : sample.pages} />}
              {tab === 'code' && (
                <PanelSection title="JSX for this configuration">
                  <CodeBlock title="Viewer.tsx" code={viewerCode(src, options, { handle: true, events: true })} />
                </PanelSection>
              )}
            </div>
          </SidePanel>
        )}
        {!wide && panel && <button type="button" aria-label="Close the developer panel" className="absolute inset-0 z-20 bg-ink/20" onClick={() => setPanel(false)} />}
      </div>
      {!own && !panel && <TipsBar tips={sample.viewerTips} />}
    </div>
  );
}

function TipsBar({ tips }: { tips: string[] }) {
  return (
    <p className="hidden shrink-0 items-center gap-2 border-t border-line bg-brand-mist px-5 py-2 text-sm text-brand-ink md:flex">
      <Lightbulb width={16} height={16} className="shrink-0" />
      <span className="truncate">{tips[0]}</span>
    </p>
  );
}

function ApiPanel({ viewer, log, info }: { viewer: RefObject<PdfViewerHandle | null>; log: (k: 'call' | 'error', name: string, detail?: string) => void; info: { pageCount: number; page: number } | null }) {
  const [page, setPage] = useState('2');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ call: string; value: string } | null>(null);
  const pageId = useId();
  const queryId = useId();
  const call = async (code: string, fn: (v: PdfViewerHandle) => unknown) => {
    const v = viewer.current;
    if (!v) return;
    try {
      const out = await fn(v);
      const value = out === undefined ? 'done' : String(out);
      setResult({ call: code, value });
      log('call', code, out === undefined ? '' : `→ ${value}`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setResult({ call: code, value: msg });
      log('error', code, msg);
    }
  };
  return (
    <>
      <PanelSection title="Document">
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-surface/70 px-3 py-2"><dt className="text-xs text-subtle">Current page</dt><dd className="font-semibold tabular-nums">{info?.page ?? '–'}</dd></div>
          <div className="rounded-lg bg-surface/70 px-3 py-2"><dt className="text-xs text-subtle">Pages</dt><dd className="font-semibold tabular-nums">{info?.pageCount ?? '–'}</dd></div>
        </dl>
      </PanelSection>
      <PanelSection title="goToPage">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(page); call(`goToPage(${n})`, (v) => v.goToPage(n)); }}>
          <label htmlFor={pageId} className="sr-only">Page number</label>
          <input id={pageId} className="field w-20 tabular-nums" type="number" min={1} max={info?.pageCount ?? undefined} value={page} onChange={(e) => setPage(e.target.value)} />
          <button className="btn btn-secondary btn-sm" type="submit">Go to page</button>
        </form>
      </PanelSection>
      <PanelSection title="setZoom">
        <div className="flex flex-wrap gap-1.5">
          {ZOOMS.map((z) => (
            <button key={z.label} type="button" className="btn btn-secondary btn-sm" onClick={() => call(`setZoom(${typeof z.value === 'string' ? `'${z.value}'` : z.value})`, (v) => v.setZoom(z.value))}>
              {z.label}
            </button>
          ))}
        </div>
      </PanelSection>
      <PanelSection title="search">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); call(`await search('${query.replace(/'/g, "\\'")}')`, (v) => v.search(query).then((n) => `${n} ${n === 1 ? 'match' : 'matches'}`)); }}>
          <label htmlFor={queryId} className="sr-only">Search text</label>
          <input id={queryId} className="field min-w-0 flex-1" type="search" placeholder="e.g. browser" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn btn-secondary btn-sm" type="submit">Search</button>
        </form>
      </PanelSection>
      <PanelSection title="Read and act">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => call('getCurrentPage()', (v) => v.getCurrentPage())}>getCurrentPage()</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => call('getPageCount()', (v) => v.getPageCount())}>getPageCount()</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => call('print()', (v) => v.print())}>print()</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => call('download()', (v) => v.download())}>download()</button>
        </div>
      </PanelSection>
      <PanelSection title="Last call">
        {result ? (
          <p className="rounded-lg bg-navy px-3 py-2 font-mono text-xs leading-5 text-slate-100">
            viewer.current.{result.call}
            <span className="block text-[#a5f3fc]">→ {result.value}</span>
          </p>
        ) : (
          <p className="text-sm text-subtle">Use the buttons above: each one calls the handle you get with <code>ref</code>.</p>
        )}
      </PanelSection>
    </>
  );
}

function OptionsPanel({ options, setOptions, pageCount }: { options: ViewerOptions; setOptions: (o: ViewerOptions) => void; pageCount?: number }) {
  const set = (patch: Partial<ViewerOptions>) => setOptions({ ...options, ...patch });
  const items = options.toolbar === false ? [] : options.toolbar;
  const toggleItem = (it: ToolbarItem, on: boolean) => {
    const next = TOOLBAR_ITEMS.filter((t) => (t === it ? on : items.includes(t)));
    set({ toolbar: next });
  };
  const zoomId = useId();
  const pageId = useId();
  return (
    <>
      <PanelSection title="toolbar">
        <Switch label="Show the toolbar" checked={options.toolbar !== false} onChange={(v) => set({ toolbar: v ? [...TOOLBAR_ITEMS] : false })} />
        {options.toolbar !== false && (
          <fieldset className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
            <legend className="sr-only">Toolbar parts</legend>
            {TOOLBAR_ITEMS.map((it) => (
              <label key={it} className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-brand-deep" checked={items.includes(it)} onChange={(e) => toggleItem(it, e.target.checked)} />
                <code className="text-xs">{it}</code>
              </label>
            ))}
          </fieldset>
        )}
      </PanelSection>
      <PanelSection title="sidebar">
        <fieldset className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <legend className="sr-only">Sidebar at the start</legend>
          {([false, ...SIDEBAR_VIEWS] as (false | SidebarView)[]).map((v) => (
            <label key={String(v)} className="flex items-center gap-2 text-sm">
              <input type="radio" name="sidebar" className="h-4 w-4 accent-brand-deep" checked={options.sidebar === v} onChange={() => set({ sidebar: v })} />
              <code className="text-xs">{v === false ? 'false (closed)' : v}</code>
            </label>
          ))}
        </fieldset>
      </PanelSection>
      <PanelSection title="initialZoom and initialPage">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={zoomId} className="text-xs text-subtle">initialZoom</label>
            <select id={zoomId} className="field mt-1 w-full text-sm" value={String(options.initialZoom)} onChange={(e) => set({ initialZoom: /^[\d.]+$/.test(e.target.value) ? Number(e.target.value) : (e.target.value as ViewerZoom) })}>
              {ZOOMS.map((z) => <option key={z.label} value={String(z.value)}>{z.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={pageId} className="text-xs text-subtle">initialPage</label>
            <input id={pageId} className="field mt-1 w-full tabular-nums" type="number" min={1} max={pageCount} value={options.initialPage} onChange={(e) => set({ initialPage: Math.max(1, Number(e.target.value) || 1) })} />
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-subtle">These props apply when the viewer starts, so changing them here mounts a new viewer.</p>
      </PanelSection>
      <PanelSection title="Reset">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setOptions(DEFAULT_VIEWER_OPTIONS)}>Back to the defaults</button>
      </PanelSection>
    </>
  );
}
