// Reads the parts of a package README the site shows: the install, runtime-file and usage snippets, the props
// table, the handle and the styling snippet. The build runs this over the READMEs of the installed packages
// (build/site-plugin.ts), so the site shows exactly what the packages document and cannot drift from them.
// Pure: no browser or Node APIs.

export interface PropRow {
  name: string;
  type: string;
  default: string;
  description: string;
}

export interface PackageDocs {
  /** Package name from the first heading, e.g. "@inkvero/pdf-viewer". */
  name: string;
  /** The first paragraph under the title. */
  intro: string;
  install: string;
  assets: string;
  usage: string;
  props: PropRow[];
  handle: string;
  /** CSS snippet of the styles section, when there is one. */
  theming: string;
}

export interface Section {
  level: number;
  title: string;
  body: string;
}

/** Split markdown into sections at headings (outside fenced code). */
export function sections(md: string): Section[] {
  const out: Section[] = [];
  let cur: Section = { level: 0, title: '', body: '' };
  let fence = false;
  for (const line of md.split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const h = !fence && /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      out.push(cur);
      cur = { level: h[1]!.length, title: h[2]!.trim(), body: '' };
    } else cur.body += line + '\n';
  }
  out.push(cur);
  return out.filter((s) => s.level > 0 || s.body.trim());
}

/** The fenced code blocks of a piece of markdown. */
export function codeBlocks(md: string): { lang: string; code: string }[] {
  const out: { lang: string; code: string }[] = [];
  const re = /^```([\w-]*)\n([\s\S]*?)^```/gm;
  for (let m = re.exec(md); m; m = re.exec(md)) out.push({ lang: m[1] ?? '', code: m[2]!.replace(/\n$/, '') });
  return out;
}

/** Split a table row at unescaped pipes; `\|` stays a literal pipe. */
export function tableCells(row: string): string[] {
  const inner = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cell = '';
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]!;
    if (ch === '\\' && inner[i + 1] === '|') {
      cell += '|';
      i++;
    } else if (ch === '|') {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

/** The first markdown table in `md` as rows of cells, without the header and separator rows. */
export function firstTable(md: string): string[][] {
  const lines = md.split('\n');
  const start = lines.findIndex((l, i) => l.trim().startsWith('|') && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] ?? ''));
  if (start < 0) return [];
  const rows: string[][] = [];
  for (let i = start + 2; i < lines.length && lines[i]!.trim().startsWith('|'); i++) rows.push(tableCells(lines[i]!));
  return rows;
}

const stripTicks = (s: string) => s.replace(/^`|`$/g, '');

function find(secs: Section[], test: RegExp): Section | undefined {
  return secs.find((s) => test.test(s.title));
}

/** Parse a package README. Throws when a part the site relies on is missing, so a changed README fails the build. */
export function parseReadme(md: string): PackageDocs {
  const secs = sections(md);
  const title = secs.find((s) => s.level === 1);
  if (!title) throw new Error('README: no title');
  const need = (re: RegExp, what: string) => {
    const s = find(secs, re);
    if (!s) throw new Error(`README of ${title.title}: no "${what}" section`);
    return s;
  };
  const firstCode = (s: Section, what: string, lang?: RegExp) => {
    const b = codeBlocks(s.body).find((c) => !lang || lang.test(c.lang));
    if (!b) throw new Error(`README of ${title.title}: no code in "${what}"`);
    return b.code;
  };
  const install = need(/^Install$/i, 'Install');
  const assets = need(/^Runtime files$/i, 'Runtime files');
  const usage = need(/^Usage$/i, 'Usage');
  const props = need(/^Props$/i, 'Props');
  const handle = need(/^Handle$/i, 'Handle');
  const styles = find(secs, /^(Styles|Theming)/i) ?? find(secs, /scoped and what is global/i);
  const rows = firstTable(props.body).map(([name = '', type = '', def = '', description = '']) => ({
    name: stripTicks(name),
    type,
    default: def,
    description,
  }));
  if (!rows.length) throw new Error(`README of ${title.title}: empty props table`);
  return {
    name: stripTicks(title.title),
    intro: title.body.trim().split(/\n\s*\n/)[0]!.replace(/\n/g, ' '),
    install: firstCode(install, 'Install'),
    assets: firstCode(assets, 'Runtime files'),
    usage: firstCode(usage, 'Usage', /^tsx?$/),
    props: rows,
    handle: firstCode(handle, 'Handle'),
    theming: styles ? (codeBlocks(styles.body).find((c) => c.lang === 'css')?.code ?? '') : '',
  };
}

/** The top-level `- ` items of a piece of markdown, trimmed. */
export function bullets(md: string): string[] {
  return md
    .split('\n')
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2).trim());
}

export interface RendererDocs {
  /** Package name from the first heading, e.g. "@inkvero/pdf-renderer". */
  name: string;
  intro: string;
  install: string;
  example: string;
  options: { name: string; description: string }[];
  does: string[];
  doesNot: string[];
  /** The error codes of the Errors section, in the order the README names them. */
  errors: string[];
  limits: { name: string; default: string }[];
}

/** Parse the README of the renderer package. Throws when a part the site relies on is missing. */
export function parseRendererReadme(md: string): RendererDocs {
  const secs = sections(md);
  const title = secs.find((s) => s.level === 1);
  if (!title) throw new Error('README: no title');
  const name = stripTicks(title.title);
  const need = (re: RegExp, what: string) => {
    const s = find(secs, re);
    if (!s) throw new Error(`README of ${name}: no "${what}" section`);
    return s;
  };
  const firstCode = (s: Section, what: string, lang?: RegExp) => {
    const b = codeBlocks(s.body).find((c) => !lang || lang.test(c.lang));
    if (!b) throw new Error(`README of ${name}: no code in "${what}"`);
    return b.code;
  };
  const install = need(/^Install$/i, 'Install');
  const example = need(/^Example$/i, 'Example');
  const options = need(/^Options$/i, 'Options');
  const does = need(/^What it does$/i, 'What it does');
  const doesNot = need(/^What it does not do$/i, 'What it does not do');
  const errors = need(/^Errors$/i, 'Errors');
  const limits = find(secs, /^Limits$/i);
  const optionRows = firstTable(options.body).map(([n = '', description = '']) => ({ name: stripTicks(n), description }));
  if (!optionRows.length) throw new Error(`README of ${name}: empty options table`);
  const codes = [...new Set([...errors.body.matchAll(/`([A-Z][A-Z_]+)`/g)].map((m) => m[1]!))];
  if (!codes.length) throw new Error(`README of ${name}: no error codes`);
  return {
    name,
    intro: title.body.trim().split(/\n\s*\n/)[0]!.replace(/\n/g, ' '),
    install: firstCode(install, 'Install'),
    example: firstCode(example, 'Example', /^(js|ts|mjs)$/),
    options: optionRows,
    does: bullets(does.body),
    doesNot: bullets(doesNot.body),
    errors: codes,
    limits: firstTable(limits?.body ?? '').map(([n = '', def = '']) => ({ name: stripTicks(n), default: def })),
  };
}

export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'link'; text: string; href: string };

/** Inline markdown of a table cell or sentence: `code`, **strong** and [links](url). Relative links are resolved
 *  against `base` (a URL of the README's folder). */
export function inlineTokens(md: string, base?: string): InlineToken[] {
  const out: InlineToken[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  for (let m = re.exec(md); m; m = re.exec(md)) {
    if (m.index > last) out.push({ kind: 'text', text: md.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'strong', text: m[2] });
    else {
      let href = m[4]!;
      if (base && !/^[a-z]+:/i.test(href) && !href.startsWith('#')) href = new URL(href, base).href;
      out.push({ kind: 'link', text: m[3]!, href });
    }
    last = m.index + m[0].length;
  }
  if (last < md.length) out.push({ kind: 'text', text: md.slice(last) });
  return out;
}
