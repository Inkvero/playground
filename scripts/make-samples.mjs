// Generates the sample documents of the showroom into public/samples/. Every word, number and name in them is
// invented for this site. Run with `npm run samples`; the outputs are committed.
//
//   welcome.pdf     designed brochure: headings, body text, a table, a vector picture, bookmarks, internal links
//   form.pdf        order form: text fields, check boxes, radio buttons, a dropdown, standard calculations/formats
//   annotated.pdf   meeting notes with existing mark-up: highlights, sticky notes with a reply, shapes, free text
//   scan.pdf        a "scanned" letter: one picture of a page, tilted by about 3 degrees, no text layer
//   contract.pdf    service agreement with made-up parties and numbers, for redaction and signing
//   report.pdf      long report with chapters, tables, charts, an outline and page numbers
//   slides.pdf      landscape slide deck
//
// The output is deterministic: dates are fixed and nothing random is used without a fixed seed.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFString,
  StandardFonts,
  appendBezierCurve,
  clip,
  closePath,
  endPath,
  lineTo,
  moveTo,
  popGraphicsState,
  pushGraphicsState,
  rgb,
} from 'pdf-lib';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, 'public', 'samples');
mkdirSync(out, { recursive: true });

const DATE = new Date('2026-03-02T09:30:00Z');
const A4 = [595.28, 841.89];

// ---- colours -----------------------------------------------------------------------------------------------
const hex = (h) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = {
  primary: hex('#6C4CF6'),
  deep: hex('#6042E8'),
  accent: hex('#06B6D4'),
  highlight: hex('#EC4899'),
  text: hex('#0F172A'),
  subtle: hex('#64748B'),
  surface: hex('#F1F5F9'),
  border: hex('#E2E8F0'),
  navy: hex('#0E162D'),
  white: rgb(1, 1, 1),
  soft: hex('#EEEAFE'),
  accentSoft: hex('#E0F7FB'),
  pinkSoft: hex('#FCE7F3'),
};
const GRADIENT = ['#C455EA', '#A852E6', '#6846E5', '#4153E1', '#2A78EC', '#1B90F0'].map(hex);
const mix = (a, b, t) => rgb(a.red + (b.red - a.red) * t, a.green + (b.green - a.green) * t, a.blue + (b.blue - a.blue) * t);
const gradientAt = (t) => {
  const stops = [0, 0.18, 0.5, 0.72, 0.88, 1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i]) return mix(GRADIENT[i - 1], GRADIENT[i], (t - stops[i - 1]) / (stops[i] - stops[i - 1]));
  }
  return GRADIENT[GRADIENT.length - 1];
};

/** The brand mark (white document, nib and ink wave) as SVG path data in a 64 x 64 box. */
const MARK = [
  'M13.03,4.27Q13.03,1.86 15.44,1.86H43.08Q45.4,1.86 45.4,4.17V16.88Q45.4,19.48 48,19.48H61.36Q62.84,19.48 62.84,20.96V59.73Q62.84,61.77 60.8,61.77H43.83L45.03,60.2C42.43,61.5 38.91,62.24 34.27,62.24C27.97,62.24 22.4,59.36 17.58,57.79C12.01,56.02 6.08,57.51 1.16,61.5C4.41,55.84 9.04,52.31 14.61,51.94C20.36,51.57 25,54.17 29.63,55.74C32.42,56.67 34.46,55.28 35.85,52.87C37.33,50.27 40.12,48.23 43.55,47.12L46.14,45.63L48.74,37.29L49.86,35.43L55.88,28.38C57.46,26.34 56.53,23.19 54.12,22.26C52.82,21.7 51.62,21.89 50.69,22.54L42.43,28.29L41.51,28.94L32.7,34.97Q31.68,35.71 31.4,36.82L27.32,51.85C23.88,50.83 18.5,49.34 13.03,49.34Z',
  'M47.72,3.52C47.72,2.23 48.46,1.95 49.21,2.78L61.91,16.51C62.66,17.34 62.38,17.72 61.45,17.62L55.88,16.88C54.96,16.7 54.31,16.32 53.57,15.58L48.93,10.76C48.28,10.11 48,9.46 47.91,8.53Z',
];

// ---- helpers -----------------------------------------------------------------------------------------------
async function newDoc(title, subject, keywords) {
  const doc = await PDFDocument.create();
  doc.setTitle(title, { showInWindowTitleBar: true });
  doc.setAuthor('The Inkvero Authors');
  doc.setSubject(subject);
  doc.setKeywords(['Inkvero', 'sample', ...keywords]);
  doc.setCreator('Inkvero playground');
  doc.setProducer('Inkvero playground sample generator (pdf-lib)');
  doc.setCreationDate(DATE);
  doc.setModificationDate(DATE);
  doc.setLanguage('en-GB');
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    italic: await doc.embedFont(StandardFonts.HelveticaOblique),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
    mono: await doc.embedFont(StandardFonts.Courier),
  };
  return { doc, fonts };
}

/** Break `text` into lines no wider than `width`. */
function wrap(text, font, size, width) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** Draw wrapped text from the top (`y` is the baseline of the first line); returns the y below the block. */
function text(page, str, { x, y, width, font, size = 10.5, lineHeight = 1.45, color = C.text }) {
  const lines = wrap(str, font, size, width);
  for (const line of lines) {
    page.drawText(line, { x, y, size, font, color });
    y -= size * lineHeight;
  }
  return y;
}

function rect(page, x, y, w, h, color, opts = {}) {
  page.drawRectangle({ x, y, width: w, height: h, color, ...opts });
}

/** A rounded rectangle (r = corner radius) as an SVG path. */
function roundRect(page, x, y, w, h, r, opts) {
  const d = `M${r},0 H${w - r} Q${w},0 ${w},${r} V${h - r} Q${w},${h} ${w - r},${h} H${r} Q0,${h} 0,${h - r} V${r} Q0,0 ${r},0 Z`;
  page.drawSvgPath(d, { x, y: y + h, ...opts });
}

/** The gradient tile with the white mark, `size` points wide, bottom-left at (x, y). The diagonal gradient is
 *  approximated by thin bands, clipped to the rounded tile. */
function brandTile(page, x, y, size) {
  const r = size * 0.25;
  const k = r * 0.4477; // control distance of a quarter circle drawn with one cubic curve
  page.pushOperators(
    pushGraphicsState(),
    moveTo(x + r, y),
    lineTo(x + size - r, y),
    appendBezierCurve(x + size - k, y, x + size, y + k, x + size, y + r),
    lineTo(x + size, y + size - r),
    appendBezierCurve(x + size, y + size - k, x + size - k, y + size, x + size - r, y + size),
    lineTo(x + r, y + size),
    appendBezierCurve(x + k, y + size, x, y + size - k, x, y + size - r),
    lineTo(x, y + r),
    appendBezierCurve(x, y + k, x + k, y, x + r, y),
    closePath(),
    clip(),
    endPath(),
  );
  const steps = 48;
  for (let i = 0; i < steps; i++) {
    // bands across the diagonal: each band is a rotated strip, drawn as a wide rectangle under the clip
    const t = i / (steps - 1);
    const d = (2 * size * i) / steps;
    page.drawSvgPath(`M${d},0 L${d + (2 * size) / steps + 0.8},0 L0,${d + (2 * size) / steps + 0.8} L0,${d} Z`, { x, y: y + size, color: gradientAt(t) });
  }
  page.pushOperators(popGraphicsState());
  const s = (size * 0.66) / 64;
  for (const d of MARK) page.drawSvgPath(d, { x: x + size * 0.15, y: y + size * 0.84, scale: s, color: C.white });
}

/** A bookmark tree (outline). `items`: { title, page (index), y?, children? }. */
function addOutline(doc, items) {
  const ctx = doc.context;
  const pages = doc.getPages();
  const rootRef = ctx.nextRef();
  const build = (list, parentRef) => {
    const refs = list.map(() => ctx.nextRef());
    let total = 0;
    list.forEach((item, i) => {
      const page = pages[item.page];
      const dict = ctx.obj({
        Title: PDFHexString.fromText(item.title),
        Parent: parentRef,
        Dest: [page.ref, 'XYZ', null, item.y ?? page.getHeight(), null],
      });
      if (i > 0) dict.set(PDFName.of('Prev'), refs[i - 1]);
      if (i < list.length - 1) dict.set(PDFName.of('Next'), refs[i + 1]);
      if (item.children?.length) {
        const sub = build(item.children, refs[i]);
        dict.set(PDFName.of('First'), sub.first);
        dict.set(PDFName.of('Last'), sub.last);
        dict.set(PDFName.of('Count'), PDFNumber.of(item.open ? sub.count : -sub.count));
        if (item.open) total += sub.count;
      }
      ctx.assign(refs[i], dict);
      total += 1;
    });
    return { first: refs[0], last: refs[refs.length - 1], count: total };
  };
  const top = build(items, rootRef);
  ctx.assign(rootRef, ctx.obj({ Type: 'Outlines', First: top.first, Last: top.last, Count: top.count }));
  doc.catalog.set(PDFName.of('Outlines'), rootRef);
}

/** A link on `page` (rect in points) to page index `target`, at height `y`. */
function linkToPage(doc, page, [x, y, w, h], target, top) {
  const dest = doc.getPages()[target];
  const annot = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [x, y, x + w, y + h],
    Border: [0, 0, 0],
    Dest: [dest.ref, 'XYZ', null, top ?? dest.getHeight(), null],
  });
  page.node.addAnnot(doc.context.register(annot));
}

function linkToUrl(doc, page, [x, y, w, h], url) {
  const annot = doc.context.obj({
    Type: 'Annot',
    Subtype: 'Link',
    Rect: [x, y, x + w, y + h],
    Border: [0, 0, 0],
    A: { Type: 'Action', S: 'URI', URI: PDFString.of(url) },
  });
  page.node.addAnnot(doc.context.register(annot));
}

/** Simple table: `cols` widths, first row is the header. Returns the y below it. */
function table(page, { x, y, cols, rows, fonts, size = 9.5, rowH = 22, zebra = true, align = [] }) {
  const width = cols.reduce((a, b) => a + b, 0);
  rows.forEach((row, r) => {
    const top = y - r * rowH;
    if (r === 0) roundRect(page, x, top - rowH, width, rowH, 4, { color: C.navy });
    else if (zebra && r % 2 === 0) rect(page, x, top - rowH, width, rowH, C.surface);
    let cx = x;
    row.forEach((cell, c) => {
      const font = r === 0 ? fonts.bold : fonts.regular;
      const w = font.widthOfTextAtSize(String(cell), size);
      const tx = align[c] === 'right' ? cx + cols[c] - 10 - w : cx + 10;
      page.drawText(String(cell), { x: tx, y: top - rowH + (rowH - size) / 2 + 2, size, font, color: r === 0 ? C.white : C.text });
      cx += cols[c];
    });
  });
  const bottom = y - rows.length * rowH;
  page.drawLine({ start: { x, y: bottom }, end: { x: x + width, y: bottom }, thickness: 0.8, color: C.border });
  return bottom;
}

function footer(page, fonts, label, n, total) {
  const { width } = page.getSize();
  page.drawLine({ start: { x: 56, y: 44 }, end: { x: width - 56, y: 44 }, thickness: 0.6, color: C.border });
  page.drawText(label, { x: 56, y: 30, size: 8.5, font: fonts.regular, color: C.subtle });
  const num = total ? `${n} / ${total}` : String(n);
  page.drawText(num, { x: width - 56 - fonts.regular.widthOfTextAtSize(num, 8.5), y: 30, size: 8.5, font: fonts.regular, color: C.subtle });
}

/** A tiny seeded random generator, so the outputs do not change between runs. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

async function save(doc, name) {
  const bytes = await doc.save({ useObjectStreams: true });
  writeFileSync(path.join(out, name), bytes);
  console.log(`${name.padEnd(16)} ${doc.getPageCount()} page(s)  ${(bytes.length / 1024).toFixed(1)} KB`);
}

// ---- 1. Welcome brochure -----------------------------------------------------------------------------------
async function welcome() {
  const { doc, fonts } = await newDoc('Welcome to Inkvero', 'A short tour of the open-source PDF viewer and editor', ['brochure']);
  const [W, H] = A4;
  const M = 56;
  const pages = [doc.addPage(A4), doc.addPage(A4), doc.addPage(A4), doc.addPage(A4)];

  // Cover
  let p = pages[0];
  for (let i = 0; i < 60; i++) rect(p, 0, H - 330 + (330 * i) / 60, W, 330 / 60 + 0.5, mix(hex('#F5F3FF'), C.white, i / 59));
  brandTile(p, M, H - 150, 76);
  p.drawText('Inkvero', { x: M + 96, y: H - 118, size: 34, font: fonts.bold, color: C.text });
  p.drawText('Open-source PDF viewer and editor', { x: M + 97, y: H - 140, size: 13, font: fonts.regular, color: C.subtle });
  p.drawText('Welcome to', { x: M, y: H - 228, size: 16, font: fonts.regular, color: C.deep });
  p.drawText('PDFs, edited right where', { x: M, y: H - 262, size: 30, font: fonts.bold, color: C.text });
  p.drawText('they are opened.', { x: M, y: H - 298, size: 30, font: fonts.bold, color: C.text });

  // illustration: a page, a nib and an ink wave, drawn with vector shapes
  const ix = M + 4, iy = 300;
  p.drawEllipse({ x: ix + 140, y: iy + 110, xScale: 100, yScale: 100, color: C.soft });
  p.drawEllipse({ x: ix + 92, y: iy + 168, xScale: 30, yScale: 30, color: C.accentSoft });
  p.drawEllipse({ x: ix + 196, y: iy + 34, xScale: 20, yScale: 20, color: C.pinkSoft });
  roundRect(p, ix + 262, iy + 4, 180, 196, 14, { color: C.surface });
  roundRect(p, ix + 246, iy + 18, 180, 196, 14, { color: C.white, borderColor: C.border, borderWidth: 1.2 });
  for (let i = 0; i < 8; i++) {
    const w = [140, 124, 146, 112, 138, 84, 140, 66][i];
    rect(p, ix + 266, iy + 186 - i * 20, w, 7, i === 0 ? C.primary : C.border);
  }
  rect(p, ix + 266, iy + 102, 104, 14, hex('#FDE68A'), { opacity: 0.8 });
  p.drawSvgPath('M0,40 C60,0 120,80 200,30 S330,10 400,46', { x: ix + 30, y: iy + 64, borderColor: C.primary, borderWidth: 5, borderLineCap: 1 });
  p.drawSvgPath('M0,0 L34,-34 L46,-22 L12,12 Z', { x: ix + 160, y: iy + 130, color: C.navy });
  p.drawSvgPath('M12,12 L0,0 L-6,22 Z', { x: ix + 160, y: iy + 130, color: C.accent });

  // contents with internal links
  let y = 250;
  p.drawText('Inside', { x: M, y, size: 12, font: fonts.bold, color: C.text });
  y -= 34;
  const toc = [
    ['1', 'What Inkvero is', 1],
    ['2', 'What you can do with it', 2],
    ['3', 'How it keeps your files private', 3],
  ];
  for (const [n, label, target] of toc) {
    roundRect(p, M, y - 8, W - 2 * M, 30, 8, { color: C.surface });
    p.drawText(n, { x: M + 14, y: y + 2, size: 11, font: fonts.bold, color: C.primary });
    p.drawText(label, { x: M + 34, y: y + 2, size: 11, font: fonts.regular, color: C.text });
    const pg = `page ${target + 1}`;
    p.drawText(pg, { x: W - M - 14 - fonts.regular.widthOfTextAtSize(pg, 9.5), y: y + 2, size: 9.5, font: fonts.regular, color: C.subtle });
    linkToPage(doc, p, [M, y - 8, W - 2 * M, 30], target);
    y -= 38;
  }
  p.drawText('A sample document of the Inkvero playground. All names and figures in it are invented.', {
    x: M, y: 64, size: 8.5, font: fonts.italic, color: C.subtle,
  });

  // Page 2: What Inkvero is
  p = pages[1];
  rect(p, 0, H - 8, W, 8, C.primary);
  p.drawText('1', { x: M, y: H - 92, size: 40, font: fonts.bold, color: C.soft });
  p.drawText('What Inkvero is', { x: M + 40, y: H - 86, size: 24, font: fonts.bold, color: C.text });
  y = H - 130;
  y = text(p, 'Inkvero is a pair of React components for working with PDF documents in a web page. The viewer shows a document with thumbnails, bookmarks, comments, search and printing. The editor adds everything needed to change it: text, pictures, forms, mark-up, redaction, pages, signatures and more.', { x: M, y, width: W - 2 * M, font: fonts.regular, size: 11.5, lineHeight: 1.55 });
  y -= 10;
  y = text(p, 'Both run entirely in the browser. A document you open is read from your device into the page, edited there, and saved back to your device. There is no server in between.', { x: M, y, width: W - 2 * M, font: fonts.regular, size: 11.5, lineHeight: 1.55 });
  y -= 26;
  // two cards
  const cardW = (W - 2 * M - 16) / 2;
  const cards = [
    ['@inkvero/pdf-viewer', 'Read-only and small: pages, zoom, thumbnails, bookmarks, comments, search, print and download.', C.soft, C.primary],
    ['@inkvero/pdf-editor', 'The full editor: everything the viewer does, plus editing, forms, redaction, OCR and signatures.', C.accentSoft, hex('#0E7490')],
  ];
  cards.forEach(([title, body, bg, fg], i) => {
    const cx = M + i * (cardW + 16);
    roundRect(p, cx, y - 120, cardW, 120, 12, { color: bg });
    p.drawText(title, { x: cx + 18, y: y - 30, size: 12, font: fonts.bold, color: fg });
    text(p, body, { x: cx + 18, y: y - 52, width: cardW - 36, font: fonts.regular, size: 10, color: C.text });
  });
  y -= 150;
  p.drawText('At a glance', { x: M, y, size: 14, font: fonts.bold, color: C.text });
  y -= 14;
  y = table(p, {
    x: M, y, fonts, cols: [170, 160, W - 2 * M - 330],
    rows: [
      ['Task', 'Viewer', 'Editor'],
      ['Read, search, print', 'Yes', 'Yes'],
      ['Bookmarks and comments', 'Shows them', 'Shows and edits them'],
      ['Fill and create forms', 'Shown as drawn', 'Yes'],
      ['Edit text and pages', 'No', 'Yes'],
      ['Redact, OCR, sign', 'No', 'Yes'],
      ['Runs in the browser', 'Yes', 'Yes'],
    ],
  });
  y -= 28;
  roundRect(p, M, y - 70, W - 2 * M, 70, 10, { color: C.navy });
  p.drawText('Try it:', { x: M + 20, y: y - 30, size: 11, font: fonts.bold, color: C.white });
  p.drawText('search this document for the word "browser", or open the bookmarks panel.', { x: M + 64, y: y - 30, size: 11, font: fonts.regular, color: C.white });
  p.drawText('Every heading in this brochure is also a bookmark.', { x: M + 20, y: y - 50, size: 10, font: fonts.regular, color: hex('#CBD5E1') });
  footer(p, fonts, 'Welcome to Inkvero', 2, 4);

  // Page 3: What you can do with it
  p = pages[2];
  rect(p, 0, H - 8, W, 8, C.accent);
  p.drawText('2', { x: M, y: H - 92, size: 40, font: fonts.bold, color: C.accentSoft });
  p.drawText('What you can do with it', { x: M + 40, y: H - 86, size: 24, font: fonts.bold, color: C.text });
  y = H - 130;
  const groups = [
    ['Read', 'Scroll, zoom, search, select and copy text, follow bookmarks and links, read comments.', C.primary],
    ['Annotate', 'Sticky notes, highlights, underlines, shapes and free drawing; reply to comments.', C.highlight],
    ['Edit text', 'Turn a line of the document into a text box in its own font, or find and replace.', C.deep],
    ['Pages', 'Rotate, reorder, crop, deskew, extract and split; add headers, footers and watermarks.', C.accent],
    ['Forms', 'Fill forms, add fields, and watch standard calculations update while you type.', hex('#7C3AED')],
    ['Redact', 'Remove text, pictures and annotations under a box, not just paint over them.', hex('#DC2626')],
    ['OCR', 'Recognise the text of scanned pages so it can be searched and selected.', hex('#0891B2')],
    ['Protect and sign', 'Save with a password, or sign with your own certificate file.', hex('#4F46E5')],
  ];
  const gw = (W - 2 * M - 16) / 2;
  groups.forEach(([title, body, col], i) => {
    const gx = M + (i % 2) * (gw + 16);
    const gy = y - Math.floor(i / 2) * 104;
    roundRect(p, gx, gy - 92, gw, 92, 10, { color: C.white, borderColor: C.border, borderWidth: 1 });
    p.drawCircle({ x: gx + 26, y: gy - 28, size: 10, color: col });
    p.drawText(title, { x: gx + 46, y: gy - 32, size: 12.5, font: fonts.bold, color: C.text });
    text(p, body, { x: gx + 18, y: gy - 56, width: gw - 36, font: fonts.regular, size: 9.5, color: C.subtle });
  });
  y -= 4 * 104 + 10;
  y = text(p, 'Each of these is described honestly, with its limits, in the project documentation. Redaction, passwords and signatures in particular have notes worth reading before you rely on them.', { x: M, y, width: W - 2 * M, font: fonts.italic, size: 10, color: C.subtle });
  footer(p, fonts, 'Welcome to Inkvero', 3, 4);

  // Page 4: privacy
  p = pages[3];
  rect(p, 0, H - 8, W, 8, C.highlight);
  p.drawText('3', { x: M, y: H - 92, size: 40, font: fonts.bold, color: C.pinkSoft });
  p.drawText('How it keeps your files private', { x: M + 40, y: H - 86, size: 24, font: fonts.bold, color: C.text });
  y = H - 130;
  y = text(p, 'Opening a file in Inkvero reads it into the browser tab. Nothing is sent anywhere: the parser, the fonts, the text recognition and the signing code are all part of the page.', { x: M, y, width: W - 2 * M, font: fonts.regular, size: 11.5, lineHeight: 1.55 });
  y -= 24;
  // flow diagram
  const boxes = [['Your device', 'the file'], ['Browser tab', 'Inkvero'], ['Your device', 'the saved file']];
  const bw = 130, gap = (W - 2 * M - 3 * bw) / 2;
  boxes.forEach(([a, b], i) => {
    const bx = M + i * (bw + gap);
    roundRect(p, bx, y - 80, bw, 80, 12, { color: i === 1 ? C.primary : C.surface });
    const col = i === 1 ? C.white : C.text;
    p.drawText(a, { x: bx + (bw - fonts.bold.widthOfTextAtSize(a, 11)) / 2, y: y - 36, size: 11, font: fonts.bold, color: col });
    p.drawText(b, { x: bx + (bw - fonts.regular.widthOfTextAtSize(b, 10)) / 2, y: y - 54, size: 10, font: fonts.regular, color: i === 1 ? hex('#E9E5FF') : C.subtle });
    if (i < 2) {
      const ax = bx + bw + 8, ay = y - 40;
      p.drawLine({ start: { x: ax, y: ay }, end: { x: ax + gap - 20, y: ay }, thickness: 2, color: C.subtle });
      p.drawSvgPath('M0,0 L-8,-5 L-8,5 Z', { x: ax + gap - 14, y: ay, color: C.subtle });
    }
  });
  y -= 112;
  const points = [
    ['No uploads.', 'There is no server that receives documents.'],
    ['Recovery copy.', 'While a document has unsaved changes, the editor keeps a copy in the browser storage of this site, so a closed tab can be restored. It never leaves the device and is deleted when you download or discard.'],
    ['Open source.', 'The code is published under the Apache 2.0 licence, so anyone can check what it does.'],
  ];
  for (const [lead, body] of points) {
    p.drawCircle({ x: M + 5, y: y + 3.5, size: 3.5, color: C.primary });
    p.drawText(lead, { x: M + 18, y, size: 11, font: fonts.bold, color: C.text });
    y = text(p, body, { x: M + 18 + fonts.bold.widthOfTextAtSize(lead, 11) + 4, y, width: W - 2 * M - 120, font: fonts.regular, size: 11 });
    y -= 12;
  }
  y -= 10;
  roundRect(p, M, y - 64, W - 2 * M, 64, 10, { color: C.soft });
  p.drawText('Back to the contents', { x: M + 20, y: y - 28, size: 11, font: fonts.bold, color: C.deep });
  p.drawText('This box is a link to the first page.', { x: M + 20, y: y - 46, size: 10, font: fonts.regular, color: C.subtle });
  linkToPage(doc, p, [M, y - 64, W - 2 * M, 64], 0);
  y -= 96;
  p.drawText('Source code: github.com/Inkvero/inkvero', { x: M, y, size: 10, font: fonts.regular, color: C.deep });
  linkToUrl(doc, p, [M, y - 4, fonts.regular.widthOfTextAtSize('Source code: github.com/Inkvero/inkvero', 10), 16], 'https://github.com/Inkvero/inkvero');
  footer(p, fonts, 'Welcome to Inkvero', 4, 4);

  addOutline(doc, [
    { title: 'Welcome to Inkvero', page: 0 },
    { title: '1  What Inkvero is', page: 1, open: true, children: [{ title: 'At a glance', page: 1, y: 470 }] },
    { title: '2  What you can do with it', page: 2 },
    { title: '3  How it keeps your files private', page: 3 },
  ]);
  doc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  await save(doc, 'welcome.pdf');
}

// ---- 2. Interactive form ------------------------------------------------------------------------------------
const js = (doc, code) => doc.context.obj({ Type: 'Action', S: 'JavaScript', JS: PDFString.of(code) });
function setActions(doc, field, actions) {
  const dict = {};
  for (const [k, code] of Object.entries(actions)) dict[k] = js(doc, code);
  field.acroField.dict.set(PDFName.of('AA'), doc.context.obj(dict));
}

async function form() {
  const { doc, fonts } = await newDoc('Order form: Lumen & Quill paper goods', 'An interactive order form with calculated totals', ['form', 'AcroForm']);
  const [W, H] = A4;
  const M = 56;
  const p = doc.addPage(A4);
  const f = doc.getForm();
  const field = (opts) => ({ borderColor: C.border, borderWidth: 1, backgroundColor: hex('#FBFBFE'), textColor: C.text, font: fonts.regular, ...opts });

  rect(p, 0, H - 110, W, 110, C.navy);
  p.drawText('Lumen & Quill', { x: M, y: H - 58, size: 22, font: fonts.bold, color: C.white });
  p.drawText('Paper goods order form', { x: M, y: H - 80, size: 12, font: fonts.regular, color: hex('#CBD5E1') });
  p.drawText('Invented shop, sample form', { x: W - M - fonts.italic.widthOfTextAtSize('Invented shop, sample form', 9), y: H - 80, size: 9, font: fonts.italic, color: hex('#94A3B8') });

  const label = (s, x, y) => p.drawText(s, { x, y, size: 9, font: fonts.bold, color: C.subtle });
  let y = H - 150;
  p.drawText('Your details', { x: M, y, size: 13, font: fonts.bold, color: C.text });
  y -= 26;
  const half = (W - 2 * M - 16) / 2;
  label('FULL NAME', M, y);
  label('EMAIL', M + half + 16, y);
  const name = f.createTextField('customer.name');
  name.addToPage(p, field({ x: M, y: y - 30, width: half, height: 24 }));
  const email = f.createTextField('customer.email');
  email.addToPage(p, field({ x: M + half + 16, y: y - 30, width: half, height: 24 }));
  y -= 50;
  label('ORDER DATE (DD.MM.YYYY)', M, y);
  label('PAPER COLOUR', M + half + 16, y);
  const date = f.createTextField('order.date');
  date.addToPage(p, field({ x: M, y: y - 30, width: half, height: 24 }));
  setActions(doc, date, { F: 'AFDate_FormatEx("dd.mm.yyyy");', K: 'AFDate_KeystrokeEx("dd.mm.yyyy");' });
  const colour = f.createDropdown('order.colour');
  colour.addOptions(['Chalk white', 'Harbour blue', 'Moss green', 'Clay red']);
  colour.select('Chalk white');
  colour.addToPage(p, field({ x: M + half + 16, y: y - 30, width: half, height: 24 }));

  y -= 66;
  p.drawText('Items', { x: M, y, size: 13, font: fonts.bold, color: C.text });
  y -= 14;
  const cols = [210, 80, 70, W - 2 * M - 360];
  roundRect(p, M, y - 24, W - 2 * M, 24, 4, { color: C.surface });
  ['Item', 'Unit price', 'Quantity', 'Line total'].forEach((h, i) => {
    const x = M + cols.slice(0, i).reduce((a, b) => a + b, 0);
    p.drawText(h, { x: x + 10, y: y - 16, size: 9, font: fonts.bold, color: C.subtle });
  });
  y -= 24;
  const items = [
    ['Dot-grid notebook, A5', 8.5],
    ['Fountain pen ink, 50 ml', 12.0],
    ['Letter paper, 100 sheets', 6.25],
  ];
  const totals = [];
  items.forEach(([desc, price], i) => {
    const ry = y - (i + 1) * 38;
    p.drawText(desc, { x: M + 10, y: ry + 13, size: 10.5, font: fonts.regular, color: C.text });
    const ps = `EUR ${price.toFixed(2)}`;
    p.drawText(ps, { x: M + cols[0] + 10, y: ry + 13, size: 10.5, font: fonts.regular, color: C.text });
    const qty = f.createTextField(`qty${i + 1}`);
    qty.setAlignment(2);
    qty.addToPage(p, field({ x: M + cols[0] + cols[1] + 6, y: ry + 4, width: cols[2] - 12, height: 24 }));
    setActions(doc, qty, { K: 'AFNumber_Keystroke(0, 0, 0, 0, "", true);', F: 'AFNumber_Format(0, 0, 0, 0, "", true);', V: 'AFRange_Validate(true, 0, true, 99);' });
    const tot = f.createTextField(`total${i + 1}`);
    tot.setAlignment(2);
    tot.enableReadOnly();
    tot.addToPage(p, field({ x: M + cols[0] + cols[1] + cols[2] + 6, y: ry + 4, width: cols[3] - 12, height: 24, backgroundColor: C.surface }));
    setActions(doc, tot, {
      C: `event.value = this.getField("qty${i + 1}").value * ${price};`,
      F: 'AFNumber_Format(2, 0, 0, 0, "EUR ", true);',
    });
    totals.push(tot);
    p.drawLine({ start: { x: M, y: ry }, end: { x: W - M, y: ry }, thickness: 0.6, color: C.border });
  });
  y -= items.length * 38 + 16;
  const rx = M + cols[0] + cols[1];
  const rw = cols[2] + cols[3];
  const sumRow = (lbl, name, actions, bold) => {
    p.drawText(lbl, { x: rx - 150, y: y - 16, size: 10.5, font: bold ? fonts.bold : fonts.regular, color: C.text });
    const fld = f.createTextField(name);
    fld.setAlignment(2);
    if (actions.C) fld.enableReadOnly();
    fld.addToPage(p, field({ x: rx + 6, y: y - 24, width: rw - 12, height: 24, backgroundColor: actions.C ? C.surface : hex('#FBFBFE') }));
    setActions(doc, fld, actions);
    y -= 34;
    return fld;
  };
  const subtotal = sumRow('Subtotal', 'subtotal', { C: 'AFSimple_Calculate("SUM", new Array("total1", "total2", "total3"));', F: 'AFNumber_Format(2, 0, 0, 0, "EUR ", true);' });
  sumRow('Discount (%)', 'discount', { K: 'AFNumber_Keystroke(0, 0, 0, 0, "", true);', F: 'AFNumber_Format(0, 0, 0, 0, "", true);', V: 'AFRange_Validate(true, 0, true, 30);' });
  const grand = sumRow('Total to pay', 'grand', {
    C: 'event.value = this.getField("subtotal").value * (100 - this.getField("discount").value) / 100;',
    F: 'AFNumber_Format(2, 0, 0, 0, "EUR ", true);',
  }, true);
  f.acroForm.dict.set(PDFName.of('CO'), doc.context.obj([...totals.map((t) => t.ref), subtotal.ref, grand.ref]));

  y -= 12;
  p.drawText('Delivery', { x: M, y, size: 13, font: fonts.bold, color: C.text });
  p.drawText('Extras', { x: M + half + 16, y, size: 13, font: fonts.bold, color: C.text });
  y -= 26;
  const delivery = f.createRadioGroup('delivery');
  [['standard', 'Standard (3 to 5 days)'], ['express', 'Express (next day)'], ['pickup', 'Pick up at the counter']].forEach(([v, l], i) => {
    delivery.addOptionToPage(v, p, { x: M, y: y - i * 24 - 4, width: 14, height: 14, borderColor: C.subtle, borderWidth: 1 });
    p.drawText(l, { x: M + 22, y: y - i * 24, size: 10.5, font: fonts.regular, color: C.text });
  });
  delivery.select('standard');
  [['gift', 'Gift wrapping'], ['note', 'Add a handwritten card'], ['news', 'Send me the newsletter']].forEach(([v, l], i) => {
    const cb = f.createCheckBox(`extras.${v}`);
    cb.addToPage(p, { x: M + half + 16, y: y - i * 24 - 4, width: 14, height: 14, borderColor: C.subtle, borderWidth: 1 });
    p.drawText(l, { x: M + half + 38, y: y - i * 24, size: 10.5, font: fonts.regular, color: C.text });
  });
  y -= 86;
  label('NOTES FOR THE SHOP', M, y);
  const notes = f.createTextField('notes');
  notes.enableMultiline();
  notes.addToPage(p, field({ x: M, y: y - 70, width: W - 2 * M, height: 60 }));
  y -= 96;
  const agree = f.createCheckBox('agree');
  agree.addToPage(p, { x: M, y: y - 4, width: 14, height: 14, borderColor: C.subtle, borderWidth: 1 });
  p.drawText('I have checked the order. (Nothing is ordered: this shop does not exist.)', { x: M + 22, y, size: 10, font: fonts.regular, color: C.text });

  footer(p, fonts, 'Lumen & Quill order form - sample with invented content', 1);
  // one font size for every text field and the dropdown (pdf-lib's default is "auto")
  for (const fl of f.getFields()) if (typeof fl.setFontSize === 'function') fl.setFontSize(11);
  await save(doc, 'form.pdf');
}

// ---- 3. Annotated notes -------------------------------------------------------------------------------------
async function annotated() {
  const { doc, fonts } = await newDoc('Design review notes', 'Meeting notes with comments and mark-up', ['annotations', 'comments']);
  const [W, H] = A4;
  const M = 64;
  const p = doc.addPage(A4);
  const ctx = doc.context;
  const pdfDate = "D:20260302093000+01'00'";
  let id = 0;
  const annot = (dict) => {
    const ref = ctx.register(ctx.obj({ Type: 'Annot', F: 4, M: PDFString.of(pdfDate), CreationDate: PDFString.of(pdfDate), NM: PDFString.of(`sample-${++id}`), ...dict }));
    p.node.addAnnot(ref);
    return ref;
  };
  const str = (s) => PDFHexString.fromText(s);

  p.drawText('Design review notes', { x: M, y: H - 92, size: 24, font: fonts.bold, color: C.text });
  p.drawText('Harbour Lane community garden website, second round', { x: M, y: H - 116, size: 11.5, font: fonts.regular, color: C.subtle });
  rect(p, M, H - 132, 60, 3, C.primary);
  let y = H - 170;
  const para = (s) => { y = text(p, s, { x: M, y, width: W - 2 * M, font: fonts.serif, size: 12, lineHeight: 1.5 }) - 10; };
  const lineTop = () => y;
  p.drawText('Present', { x: M, y, size: 12, font: fonts.bold, color: C.text });
  y -= 18;
  para('Ines Varga (chair), Tomas Rehn, Oluwaseun Pike, Hedda Marlow. All names are invented for this sample.');
  p.drawText('Decisions', { x: M, y, size: 12, font: fonts.bold, color: C.text });
  y -= 18;
  const d1 = lineTop();
  para('The home page leads with the planting calendar, because it is what visitors ask about most often.');
  const d2 = lineTop();
  para('The volunteer sign-up moves from a separate page into a short form at the end of every event page.');
  const d3 = lineTop();
  para('Photos of the beds are shown in a simple grid without captions, at least until the autumn harvest.');
  p.drawText('Open questions', { x: M, y, size: 12, font: fonts.bold, color: C.text });
  y -= 18;
  const q1 = lineTop();
  para('Should the calendar be printable as one page per month, or as a single long list for the whole season?');
  para('Who looks after the tool library schedule while Tomas is away in July and the first half of August?');
  // a simple sketch for the shapes
  y -= 6;
  p.drawText('Layout sketch', { x: M, y, size: 12, font: fonts.bold, color: C.text });
  y -= 16;
  const sx = M, sy = y - 170;
  rect(p, sx, sy, 300, 170, C.white, { borderColor: C.border, borderWidth: 1 });
  rect(p, sx + 14, sy + 134, 272, 22, C.surface);
  rect(p, sx + 14, sy + 64, 170, 60, C.soft);
  rect(p, sx + 194, sy + 64, 92, 60, C.accentSoft);
  rect(p, sx + 14, sy + 14, 272, 40, C.surface);
  p.drawText('header', { x: sx + 22, y: sy + 141, size: 8, font: fonts.regular, color: C.subtle });
  p.drawText('planting calendar', { x: sx + 22, y: sy + 110, size: 8, font: fonts.regular, color: C.subtle });
  p.drawText('events', { x: sx + 202, y: sy + 110, size: 8, font: fonts.regular, color: C.subtle });
  p.drawText('photo grid', { x: sx + 22, y: sy + 40, size: 8, font: fonts.regular, color: C.subtle });
  footer(p, fonts, 'Design review notes - sample with invented content', 1);

  // highlight on the first decision (two lines)
  const w1 = fonts.serif.widthOfTextAtSize('The home page leads with the planting calendar,', 12);
  const quad = (x, base, w) => [x, base + 12, x + w, base + 12, x, base - 3, x + w, base - 3];
  const hl = annot({
    Subtype: 'Highlight', Rect: [M, d1 - 3, M + w1, d1 + 12], QuadPoints: quad(M, d1, w1), C: [1, 0.86, 0.3],
    T: str('Ines Varga'), Contents: str('Agreed by everyone. Let us check the calendar data before launch.'), CA: 1,
  });
  // reply to the highlight
  annot({ Subtype: 'Text', Rect: [M, d1 - 3, M + 20, d1 + 17], IRT: hl, RT: 'R', T: str('Tomas Rehn'), Contents: str('I will export this year\'s sowing dates by Friday.'), Name: 'Comment', C: [1, 0.86, 0.3] });
  // underline on the second decision: from "a short form" to the end of its first line
  const line2 = wrap('The volunteer sign-up moves from a separate page into a short form at the end of every event page.', fonts.serif, 12, W - 2 * M)[0];
  const cut = line2.indexOf('a short form');
  const x2 = M + fonts.serif.widthOfTextAtSize(line2.slice(0, cut), 12);
  const w2 = fonts.serif.widthOfTextAtSize(line2.slice(cut), 12);
  annot({ Subtype: 'Underline', Rect: [x2, d2 - 3, x2 + w2, d2 + 12], QuadPoints: quad(x2, d2, w2), C: [0.02, 0.71, 0.83], T: str('Oluwaseun Pike'), Contents: str('Keep it to three fields: name, email, which event.') });
  // strikeout on the third decision
  const w3 = fonts.serif.widthOfTextAtSize('without captions', 12);
  const x3 = M + fonts.serif.widthOfTextAtSize('Photos of the beds are shown in a simple grid ', 12);
  annot({ Subtype: 'StrikeOut', Rect: [x3, d3 - 3, x3 + w3, d3 + 12], QuadPoints: quad(x3, d3, w3), C: [0.93, 0.28, 0.6], T: str('Hedda Marlow'), Contents: str('Captions help people find their own bed. Suggest short ones.') });
  // sticky note with a reply, next to the open question
  const note = annot({ Subtype: 'Text', Rect: [W - M + 14, q1 - 6, W - M + 34, q1 + 14], Name: 'Comment', C: [0.42, 0.3, 0.96], T: str('Hedda Marlow'), Contents: str('A printable month view would help the people who do not use the website.'), Open: false });
  annot({ Subtype: 'Text', Rect: [W - M + 14, q1 - 6, W - M + 34, q1 + 14], IRT: note, RT: 'R', Name: 'Comment', T: str('Ines Varga'), Contents: str('Good point. Let us offer both and see which one gets used.') });
  // shapes on the sketch
  annot({ Subtype: 'Square', Rect: [sx + 8, sy + 58, sx + 190, sy + 130], C: [0.42, 0.3, 0.96], BS: { W: 2 }, T: str('Tomas Rehn'), Contents: str('Make this block taller on phones.') });
  annot({ Subtype: 'Circle', Rect: [sx + 188, sy + 56, sx + 292, sy + 132], C: [0.93, 0.28, 0.6], BS: { W: 2 }, T: str('Oluwaseun Pike'), Contents: str('Events could move below the calendar.') });
  annot({ Subtype: 'Line', Rect: [sx + 296, sy + 80, sx + 380, sy + 150], L: [sx + 376, sy + 146, sx + 300, sy + 96], LE: ['None', 'OpenArrow'], C: [0.06, 0.09, 0.16], BS: { W: 1.5 }, T: str('Ines Varga'), Contents: str('Arrow to the events box') });
  annot({
    Subtype: 'FreeText', Rect: [sx + 316, sy + 140, W - M + 10, sy + 182], DA: PDFString.of('/Helv 10 Tf 0.38 0.26 0.91 rg'),
    Contents: str('Check this on a phone before the next review.'), T: str('Ines Varga'), BS: { W: 0 },
  });
  // the font the FreeText's DA names
  const acro = ctx.obj({ Fields: [], DR: { Font: { Helv: ctx.register(ctx.obj({ Type: 'Font', Subtype: 'Type1', BaseFont: 'Helvetica', Encoding: 'WinAnsiEncoding' })) } }, DA: PDFString.of('/Helv 0 Tf 0 g') });
  doc.catalog.set(PDFName.of('AcroForm'), ctx.register(acro));
  await save(doc, 'annotated.pdf');
}

// ---- 4. "Scanned" letter ------------------------------------------------------------------------------------
async function scan() {
  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas');
  const fontsDir = path.join(root, 'node_modules', '@inkvero', 'pdf-editor', 'fonts');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'LiberationSerif-Regular.ttf'), 'ScanSerif');
  GlobalFonts.registerFromPath(path.join(fontsDir, 'LiberationSerif-Bold.ttf'), 'ScanSerifBold');
  const dpi = 150;
  const pw = Math.round((A4[0] / 72) * dpi), ph = Math.round((A4[1] / 72) * dpi);
  // the paper, drawn straight
  const paper = createCanvas(pw, ph);
  const g = paper.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, pw, ph);
  g.fillStyle = '#111111';
  const left = 150;
  let y = 230;
  g.font = '40px ScanSerifBold';
  g.fillText('Fernhill Allotment Society', left, y);
  y += 44;
  g.font = '25px ScanSerif';
  g.fillText('12 Orchard Row, Brookmere (an invented place)', left, y);
  y += 110;
  g.fillText('2 March 2026', left, y);
  y += 80;
  g.font = '29px ScanSerifBold';
  g.fillText('Plot renewal for the coming season', left, y);
  y += 64;
  g.font = '27px ScanSerif';
  const body = [
    'Dear plot holder,',
    '',
    'thank you for another good year at Fernhill. The rent for a full plot stays',
    'at 48 per season and a half plot at 26. Please renew before 15 April so that',
    'the waiting list can be offered any plots that become free.',
    '',
    'The water troughs will be turned on in the first week of April. The shared',
    'shed now has a second wheelbarrow and a new set of hand tools, kindly',
    'given by members at the autumn fair.',
    '',
    'Our open day is on Saturday 6 June from 10 until 4. We would be glad of',
    'help with the tea stall and with guided walks around the plots.',
    '',
    'With best wishes for the season,',
  ];
  for (const line of body) {
    if (line) g.fillText(line, left, y);
    y += 44;
  }
  y += 60;
  g.font = 'italic 34px ScanSerif';
  g.fillText('R. Ashdown', left, y);
  y += 44;
  g.font = '25px ScanSerif';
  g.fillText('Ruth Ashdown, plot secretary', left, y);
  // the scan: paper turned by 3 degrees on a slightly grey scanner bed, with a little noise
  const scanCanvas = createCanvas(pw, ph);
  const s = scanCanvas.getContext('2d');
  s.fillStyle = '#e9e9e6';
  s.fillRect(0, 0, pw, ph);
  s.save();
  s.translate(pw / 2, ph / 2);
  s.rotate((3 * Math.PI) / 180);
  s.scale(0.94, 0.94);
  s.drawImage(paper, -pw / 2, -ph / 2);
  s.restore();
  const img = s.getImageData(0, 0, pw, ph);
  const rand = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 18;
    const v = Math.max(0, Math.min(255, 0.3 * img.data[i] + 0.59 * img.data[i + 1] + 0.11 * img.data[i + 2] + n));
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
  }
  s.putImageData(img, 0, 0);
  const jpg = await scanCanvas.encode('jpeg', 62);

  const doc = await PDFDocument.create();
  doc.setTitle('Scanned letter', { showInWindowTitleBar: true });
  doc.setAuthor('The Inkvero Authors');
  doc.setSubject('A tilted scan without a text layer, for deskew and OCR');
  doc.setCreator('Inkvero playground');
  doc.setProducer('Inkvero playground sample generator (pdf-lib)');
  doc.setCreationDate(DATE);
  doc.setModificationDate(DATE);
  const image = await doc.embedJpg(jpg);
  const p = doc.addPage(A4);
  p.drawImage(image, { x: 0, y: 0, width: A4[0], height: A4[1] });
  await save(doc, 'scan.pdf');
}

// ---- 5. Contract ---------------------------------------------------------------------------------------------
async function contract() {
  const { doc, fonts } = await newDoc('Service agreement', 'A sample agreement for redaction and signing', ['contract', 'redaction']);
  const [W, H] = A4;
  const M = 66;
  const pages = [doc.addPage(A4), doc.addPage(A4)];
  let p = pages[0];
  const width = W - 2 * M;
  const serif = (s, y, o = {}) => text(p, s, { x: M, y, width, font: fonts.serif, size: 11.5, lineHeight: 1.5, ...o });
  p.drawText('SERVICE AGREEMENT', { x: M, y: H - 92, size: 20, font: fonts.bold, color: C.text });
  p.drawText('Agreement no. SA-2026-0417', { x: M, y: H - 112, size: 10, font: fonts.regular, color: C.subtle });
  rect(p, M, H - 126, width, 1, C.text);
  let y = H - 156;
  y = serif('This agreement is made on 2 March 2026 between the following parties. All names, addresses and numbers in this document are invented.', y) - 8;
  const party = (title, lines) => {
    roundRect(p, M, y - 92, width, 92, 6, { color: C.surface });
    p.drawText(title, { x: M + 16, y: y - 22, size: 9, font: fonts.bold, color: C.subtle });
    lines.forEach((l, i) => p.drawText(l, { x: M + 16, y: y - 42 - i * 16, size: 11, font: i === 0 ? fonts.bold : fonts.regular, color: C.text }));
    y -= 106;
  };
  party('THE CLIENT', ['Marisol Quennell', 'Quennell Bakery, 7 Tidewater Lane, Port Avenby', 'Customer no. 0042-7781 · Phone +00 555 0147']);
  party('THE PROVIDER', ['Bramblewick Web Studio', 'represented by Anton Fairweather, 31 Kiln Street, Eastholme', 'Company reg. BWS-118-2290 · Account 9917 3305 2268 4410']);
  y -= 6;
  const clause = (n, title, body) => {
    p.drawText(`${n}.  ${title}`, { x: M, y, size: 11.5, font: fonts.bold, color: C.text });
    y = serif(body, y - 18) - 10;
  };
  clause(1, 'Services', 'The Provider designs and builds a website for the Client\'s bakery with an online order page, and looks after it for twelve months after launch. The details are listed in Schedule A.');
  clause(2, 'Fees', 'The Client pays a fixed fee of 6,400.00 in three instalments: 2,000.00 on signing, 2,400.00 at the design approval and 2,000.00 at launch. Monthly care costs 85.00 from the second month after launch.');
  clause(3, 'Confidentiality', 'Both parties keep the other party\'s business information confidential. The Client\'s recipes, supplier prices and customer list are never shared with third parties.');
  clause(4, 'Payment details', 'Payments are made to the Provider\'s account 9917 3305 2268 4410 at Northgate Mutual (an invented bank), quoting the agreement number SA-2026-0417.');
  footer(p, fonts, 'Service agreement SA-2026-0417 - sample with invented content', 1, 2);

  p = pages[1];
  y = H - 92;
  clause(5, 'Term and ending', 'The agreement runs until twelve months after launch. Either party may end it with thirty days\' notice in writing; work already done is paid for.');
  clause(6, 'Ownership', 'When everything has been paid, the Client owns the website\'s design and content. The Provider may show the site in its portfolio.');
  clause(7, 'Contact', 'Day-to-day questions go to Anton Fairweather (anton.fairweather@bramblewick.example) and to Marisol Quennell (orders@quennell-bakery.example).');
  y -= 8;
  p.drawText('Schedule A: deliverables', { x: M, y, size: 11.5, font: fonts.bold, color: C.text });
  y -= 14;
  y = table(p, {
    x: M, y, fonts, cols: [width - 200, 100, 100], align: ['left', 'right', 'right'],
    rows: [
      ['Deliverable', 'Weeks', 'Fee'],
      ['Design of six page templates', '3', '2,000.00'],
      ['Online order page with pick-up times', '4', '2,400.00'],
      ['Content entry and launch', '2', '2,000.00'],
      ['Total', '9', '6,400.00'],
    ],
  });
  y -= 60;
  const sig = (x, who, role) => {
    p.drawLine({ start: { x, y }, end: { x: x + 200, y }, thickness: 0.8, color: C.text });
    p.drawText(who, { x, y: y - 16, size: 10.5, font: fonts.bold, color: C.text });
    p.drawText(role, { x, y: y - 31, size: 9.5, font: fonts.regular, color: C.subtle });
    p.drawText('Date: ____________', { x, y: y - 52, size: 9.5, font: fonts.regular, color: C.subtle });
  };
  sig(M, 'Marisol Quennell', 'for the Client');
  sig(W - M - 200, 'Anton Fairweather', 'for Bramblewick Web Studio');
  footer(p, fonts, 'Service agreement SA-2026-0417 - sample with invented content', 2, 2);
  await save(doc, 'contract.pdf');
}

// ---- 6. Long report --------------------------------------------------------------------------------------------
async function report() {
  const { doc, fonts } = await newDoc('Ardley Libraries: annual report 2025', 'A long report with chapters, tables and charts', ['report', 'outline']);
  const [W, H] = A4;
  const M = 62;
  const width = W - 2 * M;
  const rand = rng(2025);
  const branches = ['Millbrook', 'Saltgate', 'Hollin Cross', 'Wrenfield', 'Copperleigh', 'Easterby'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const outline = [];
  let page, y, pageNo = 0;
  const newPage = () => {
    page = doc.addPage(A4);
    pageNo++;
    y = H - 80;
    if (pageNo > 1) {
      page.drawText('Ardley Libraries · Annual report 2025', { x: M, y: H - 40, size: 8.5, font: fonts.regular, color: C.subtle });
      page.drawLine({ start: { x: M, y: H - 48 }, end: { x: W - M, y: H - 48 }, thickness: 0.5, color: C.border });
    }
  };
  const ensure = (h) => { if (y - h < 70) newPage(); };
  const para = (s) => {
    const lines = wrap(s, fonts.serif, 11, width);
    for (const l of lines) {
      ensure(16);
      page.drawText(l, { x: M, y, size: 11, font: fonts.serif, color: C.text });
      y -= 16;
    }
    y -= 8;
  };
  const chapter = (n, title) => {
    newPage();
    rect(page, 0, H - 210, W, 210, C.surface);
    page.drawText(`Chapter ${n}`, { x: M, y: H - 120, size: 12, font: fonts.bold, color: C.primary });
    page.drawText(title, { x: M, y: H - 152, size: 26, font: fonts.bold, color: C.text });
    outline.push({ title: `${n}. ${title}`, page: pageNo - 1, children: [] });
    y = H - 250;
  };
  const section = (title) => {
    ensure(60);
    y -= 6;
    page.drawText(title, { x: M, y, size: 14, font: fonts.bold, color: C.text });
    outline[outline.length - 1].children.push({ title, page: pageNo - 1, y: y + 20 });
    y -= 22;
  };
  const bars = (title, labels, values, color) => {
    ensure(200);
    page.drawText(title, { x: M, y, size: 10, font: fonts.bold, color: C.subtle });
    y -= 16;
    const h = 150, max = Math.max(...values) * 1.1, bw = width / labels.length;
    roundRect(page, M, y - h - 24, width, h + 24, 8, { color: hex('#FAFAFC') });
    for (let i = 0; i <= 4; i++) {
      const gy = y - h - 8 + (h * i) / 4;
      page.drawLine({ start: { x: M + 8, y: gy }, end: { x: W - M - 8, y: gy }, thickness: 0.4, color: C.border });
    }
    values.forEach((v, i) => {
      const bh = (v / max) * h;
      page.drawRectangle({ x: M + i * bw + bw * 0.22, y: y - h - 8, width: bw * 0.56, height: bh, color });
      const lab = labels[i];
      page.drawText(lab, { x: M + i * bw + (bw - fonts.regular.widthOfTextAtSize(lab, 7.5)) / 2, y: y - h - 20, size: 7.5, font: fonts.regular, color: C.subtle });
    });
    y -= h + 44;
  };

  // cover
  newPage();
  rect(page, 0, 0, W, H, C.navy);
  for (let i = 0; i < 80; i++) rect(page, 0, (H * i) / 80, 10, H / 80 + 0.5, gradientAt(i / 79));
  page.drawText('ARDLEY LIBRARIES', { x: M, y: H - 120, size: 12, font: fonts.bold, color: hex('#A5B4FC') });
  page.drawText('Annual report', { x: M, y: H - 190, size: 40, font: fonts.bold, color: C.white });
  page.drawText('2025', { x: M, y: H - 236, size: 40, font: fonts.bold, color: hex('#67E8F9') });
  page.drawText('Six branches, one reading room on wheels, and a year of new members.', { x: M, y: H - 280, size: 12, font: fonts.regular, color: hex('#CBD5E1') });
  for (let i = 0; i < 6; i++) {
    const bx = M + i * 76;
    const bh = 80 + ((i * 37) % 90);
    roundRect(page, bx, 120, 58, bh, 6, { color: gradientAt(i / 5), opacity: 0.85 });
  }
  page.drawText('Ardley is an invented town. Every figure in this report is made up for the Inkvero playground.', { x: M, y: 70, size: 8.5, font: fonts.italic, color: hex('#94A3B8') });

  // contents page (filled after the chapters exist: remember it)
  newPage();
  const contentsPage = page;
  const contentsIndex = pageNo - 1;

  const intro = [
    'Ardley Libraries is the public library service of a small invented town and the villages around it. This report describes the year 2025: how many people used the libraries, what they borrowed, which programmes ran, and how the money was spent.',
    'The year brought two changes that shaped everything else. The reading room at Saltgate reopened after its new roof was finished, and the mobile library started a weekly route to the four villages that have no branch of their own.',
    'Membership grew by a little over a tenth. Most new members joined at the children\'s reading weeks in the spring and in the summer, and most of them came back to borrow again within a month.',
  ];
  chapter(1, 'The year in brief');
  section('Highlights');
  intro.forEach(para);
  const kpis = [['Members', '18,420'], ['Loans', '214,900'], ['Visits', '162,300'], ['Events', '1,146']];
  ensure(80);
  kpis.forEach(([k, v], i) => {
    const kw = (width - 36) / 4, kx = M + i * (kw + 12);
    roundRect(page, kx, y - 64, kw, 64, 8, { color: i % 2 ? C.accentSoft : C.soft });
    page.drawText(v, { x: kx + 14, y: y - 30, size: 17, font: fonts.bold, color: C.text });
    page.drawText(k, { x: kx + 14, y: y - 50, size: 9.5, font: fonts.regular, color: C.subtle });
  });
  y -= 88;
  section('Thanks');
  para('The libraries depend on 212 volunteers, who gave more than 9,000 hours this year: shelving, running the homework club, driving the mobile library on Saturdays and reading aloud at the care homes. This report is dedicated to them.');

  chapter(2, 'Branches');
  const blurbs = [
    'is the largest branch and the home of the local history collection. Its study tables were full on most weekday afternoons, and the evening opening on Thursdays drew a steady crowd of students.',
    'reopened its reading room in April after the roof repairs. Visits climbed quickly back to their earlier level, helped by the new seating by the windows and the quiet room upstairs.',
    'is the smallest branch and shares its building with the village hall. Loans of large-print books grew by a quarter, and the knitting group moved its weekly meeting here.',
    'ran the busiest children\'s programme of the year, with a reading week in every school holiday and a puzzle club on Saturday mornings.',
    'added a tool and seed library in the spring. More than 300 items were lent, from ladders to bean seeds, and almost all of them came back on time.',
    'saw the largest rise in new members, after the mobile library began to stop at the market square every Tuesday morning.',
  ];
  branches.forEach((b, i) => {
    section(b);
    para(`${b} ${blurbs[i]}`);
    const loans = months.map(() => Math.round(1200 + rand() * 1800 + i * 150));
    bars(`${b}: loans per month`, months, loans, gradientAt(i / 5));
    ensure(170);
    y = table(page, {
      x: M, y, fonts, cols: [width - 240, 120, 120], align: ['left', 'right', 'right'],
      rows: [
        ['Measure', '2024', '2025'],
        ['Visits', (18000 + i * 2100).toLocaleString('en-GB'), (19400 + i * 2300).toLocaleString('en-GB')],
        ['Loans', (26000 + i * 3100).toLocaleString('en-GB'), loans.reduce((a, c) => a + c, 0).toLocaleString('en-GB')],
        ['New members', String(410 + i * 37), String(470 + i * 41)],
        ['Events', String(120 + i * 9), String(140 + i * 11)],
        ['Volunteer hours', String(1100 + i * 90), String(1260 + i * 95)],
      ],
    }) - 24;
  });

  chapter(3, 'Programmes');
  const programmes = [
    ['Reading weeks', 'Four reading weeks for children ran in the school holidays. Each child who read six books received a stamped certificate; 1,380 certificates were handed out, three hundred more than last year.'],
    ['The mobile library', 'The mobile library visited Ashby Moor, Fenwick, Little Ardley and Carrow Bridge once a week. It carried about 2,500 books and lent 19,600 of them over the year, many to readers who had not used a library for years.'],
    ['Digital help', 'Volunteers helped 2,140 people with their phones, tablets and online forms at drop-in sessions. The most common questions were about video calls, bus timetables and paying bills online.'],
    ['Local history', 'The history room scanned 3,200 photographs of the town from the last century. Each one now has a short description written by a volunteer, and they can be searched at the Millbrook branch.'],
  ];
  for (const [t, b] of programmes) {
    section(t);
    para(b);
    para('Feedback cards were collected after every session. Most visitors said they would come again, and many suggested a friend who might come too. Their comments are summarised in the appendix tables at the end of this report.');
  }
  bars('Events per month, all branches', months, months.map((_, i) => 60 + Math.round(40 * Math.sin(i / 2) + rand() * 30 + 30)), C.accent);

  chapter(4, 'Finances');
  section('Income');
  para('The service is funded mainly by the town council, with smaller amounts from fines, room hire, the café at Millbrook and grants for the local history project. All figures are in thousands of an invented currency.');
  y = table(page, {
    x: M, y, fonts, cols: [width - 240, 120, 120], align: ['left', 'right', 'right'],
    rows: [['Source', '2024', '2025'], ['Town council', '1,840', '1,905'], ['Grants', '96', '142'], ['Room hire and café', '61', '74'], ['Fines and fees', '18', '12'], ['Total', '2,015', '2,133']],
  }) - 28;
  section('Spending');
  para('Most of the money pays the staff who keep six branches and the mobile library open. Book buying rose slightly, and the Saltgate roof was paid from a separate repair fund agreed in 2023.');
  y = table(page, {
    x: M, y, fonts, cols: [width - 240, 120, 120], align: ['left', 'right', 'right'],
    rows: [['Item', '2024', '2025'], ['Staff', '1,310', '1,352'], ['Books and media', '262', '281'], ['Buildings', '228', '236'], ['Mobile library', '84', '121'], ['Programmes', '72', '83'], ['Total', '1,956', '2,073']],
  }) - 28;
  bars('Spending by quarter', ['Q1', 'Q2', 'Q3', 'Q4'], [492, 515, 547, 519], C.primary);

  chapter(5, 'Looking ahead');
  section('Plans for 2026');
  para('Next year the libraries want to extend the mobile route to two more villages, open the Copperleigh tool library on Saturdays, and start a reading group for people learning the language.');
  para('The local history room will publish its first printed booklet of photographs, and the Millbrook study tables will get better lighting before the exam season.');
  section('How to help');
  para('New volunteers are always welcome. Anyone can ask at the counter of any branch; there is a short training session every month, and a cup of tea at the end of it.');

  chapter(6, 'Appendix');
  section('Loans by branch and month');
  const rows = [['Branch', ...months.slice(0, 6)]];
  branches.forEach((b) => rows.push([b, ...months.slice(0, 6).map(() => String(Math.round(1200 + rand() * 1800)))]));
  y = table(page, { x: M, y, fonts, size: 8.5, cols: [width - 6 * 52, 52, 52, 52, 52, 52, 52], align: ['left', 'right', 'right', 'right', 'right', 'right', 'right'], rows }) - 24;
  const rows2 = [['Branch', ...months.slice(6)]];
  branches.forEach((b) => rows2.push([b, ...months.slice(6).map(() => String(Math.round(1200 + rand() * 1800)))]));
  ensure(190);
  y = table(page, { x: M, y, fonts, size: 8.5, cols: [width - 6 * 52, 52, 52, 52, 52, 52, 52], align: ['left', 'right', 'right', 'right', 'right', 'right', 'right'], rows: rows2 }) - 24;
  section('About this report');
  para('This is a sample document of the Inkvero playground. Ardley, its branches, people and figures do not exist. Use it to try search (for example "volunteers"), the bookmarks panel and the page thumbnails.');

  // contents page
  page = contentsPage;
  page.drawText('Contents', { x: M, y: H - 110, size: 26, font: fonts.bold, color: C.text });
  let cy = H - 160;
  for (const ch of outline) {
    page.drawText(ch.title, { x: M, y: cy, size: 13, font: fonts.bold, color: C.text });
    const pn = String(ch.page + 1);
    page.drawText(pn, { x: W - M - fonts.bold.widthOfTextAtSize(pn, 13), y: cy, size: 13, font: fonts.bold, color: C.primary });
    linkToPage(doc, page, [M, cy - 6, width, 22], ch.page);
    cy -= 22;
    for (const s of ch.children.slice(0, 8)) {
      page.drawText(s.title, { x: M + 18, y: cy, size: 10.5, font: fonts.regular, color: C.subtle });
      const sp = String(s.page + 1);
      page.drawText(sp, { x: W - M - fonts.regular.widthOfTextAtSize(sp, 10.5), y: cy, size: 10.5, font: fonts.regular, color: C.subtle });
      linkToPage(doc, page, [M + 18, cy - 5, width - 18, 18], s.page, s.y);
      cy -= 18;
    }
    cy -= 12;
  }
  // page numbers
  const total = doc.getPageCount();
  doc.getPages().forEach((pg, i) => {
    if (i === 0) return;
    const s = `${i + 1} / ${total}`;
    pg.drawText(s, { x: W - M - fonts.regular.widthOfTextAtSize(s, 8.5), y: 30, size: 8.5, font: fonts.regular, color: C.subtle });
  });
  addOutline(doc, [{ title: 'Cover', page: 0 }, { title: 'Contents', page: contentsIndex }, ...outline.map((o) => ({ ...o, open: o.children.length <= 4 }))]);
  doc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  await save(doc, 'report.pdf');
}

// ---- 7. Slides --------------------------------------------------------------------------------------------
async function slides() {
  const { doc, fonts } = await newDoc('Kestrel Valley trail plan', 'A landscape slide deck', ['slides', 'landscape']);
  const W = 960, H = 540;
  const add = () => doc.addPage([W, H]);
  const num = (p, n) => p.drawText(`${n}`, { x: W - 56, y: 30, size: 11, font: fonts.regular, color: C.subtle });
  const title = (p, s, sub) => {
    p.drawText(s, { x: 64, y: H - 96, size: 34, font: fonts.bold, color: C.text });
    if (sub) p.drawText(sub, { x: 64, y: H - 128, size: 15, font: fonts.regular, color: C.subtle });
  };

  // 1: title
  let p = add();
  rect(p, 0, 0, W, H, C.navy);
  for (let i = 0; i < 120; i++) rect(p, (W * i) / 120, 0, W / 120 + 0.5, 12, gradientAt(i / 119));
  // hills
  p.drawSvgPath('M0,0 C160,-120 300,-40 480,-140 S800,-60 960,-150 V0 Z', { x: 0, y: 12, color: hex('#1E2A4A') });
  p.drawSvgPath('M0,0 C200,-80 360,-20 560,-90 S820,-30 960,-70 V0 Z', { x: 0, y: 12, color: hex('#283A63') });
  p.drawCircle({ x: 780, y: 400, size: 46, color: hex('#FDE68A') });
  p.drawText('KESTREL VALLEY', { x: 64, y: 390, size: 14, font: fonts.bold, color: hex('#67E8F9') });
  p.drawText('A trail plan for', { x: 64, y: 330, size: 44, font: fonts.bold, color: C.white });
  p.drawText('the next three years', { x: 64, y: 280, size: 44, font: fonts.bold, color: C.white });
  p.drawText('Parish walking group · invented example deck', { x: 64, y: 238, size: 15, font: fonts.regular, color: hex('#CBD5E1') });

  // 2: three ideas
  p = add();
  title(p, 'Three ideas', 'What we heard at the spring meetings');
  const ideas = [
    ['Connect', 'Join the river path to the old railway line, so a loop walk needs no road.', C.primary, C.soft],
    ['Signpost', 'Fifty new wooden signs at every junction, with distances in minutes.', C.accent, C.accentSoft],
    ['Rest', 'Twelve benches at the viewpoints, each looked after by a local family.', C.highlight, C.pinkSoft],
  ];
  ideas.forEach(([t, b, col, bg], i) => {
    const x = 64 + i * 284;
    roundRect(p, x, 96, 260, 270, 16, { color: bg });
    p.drawCircle({ x: x + 44, y: 320, size: 22, color: col });
    p.drawText(String(i + 1), { x: x + 39, y: 313, size: 18, font: fonts.bold, color: C.white });
    p.drawText(t, { x: x + 24, y: 256, size: 22, font: fonts.bold, color: C.text });
    text(p, b, { x: x + 24, y: 222, width: 212, font: fonts.regular, size: 14, color: C.text });
  });
  num(p, 2);

  // 3: chart
  p = add();
  title(p, 'Walkers counted at the bridge', 'Monthly average per day, invented numbers');
  const vals = [22, 25, 41, 58, 74, 96, 118, 112, 80, 52, 31, 24];
  const mths = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const cx = 96, cy = 80, cw = 760, chh = 300;
  for (let i = 0; i <= 4; i++) {
    p.drawLine({ start: { x: cx, y: cy + (chh * i) / 4 }, end: { x: cx + cw, y: cy + (chh * i) / 4 }, thickness: 0.6, color: C.border });
    p.drawText(String(i * 30), { x: cx - 30, y: cy + (chh * i) / 4 - 4, size: 10, font: fonts.regular, color: C.subtle });
  }
  vals.forEach((v, i) => {
    const bw = cw / 12;
    p.drawRectangle({ x: cx + i * bw + bw * 0.2, y: cy, width: bw * 0.6, height: (v / 120) * chh, color: gradientAt(i / 11) });
    p.drawText(mths[i], { x: cx + i * bw + bw / 2 - 4, y: cy - 18, size: 11, font: fonts.regular, color: C.subtle });
  });
  num(p, 3);

  // 4: quote
  p = add();
  rect(p, 0, 0, W, H, C.soft);
  p.drawText('“', { x: 64, y: 330, size: 160, font: fonts.serif, color: C.primary });
  text(p, 'A good path is one you can walk with a pushchair, a dog and your grandmother, and still want to walk again next week.', { x: 150, y: 330, width: 680, font: fonts.serif, size: 30, lineHeight: 1.35, color: C.text });
  p.drawText('A member of the walking group, at the spring meeting', { x: 150, y: 170, size: 14, font: fonts.regular, color: C.subtle });
  num(p, 4);

  // 5: timeline
  p = add();
  title(p, 'Timeline', 'Each step is paid for before the next one starts');
  p.drawLine({ start: { x: 110, y: 260 }, end: { x: 850, y: 260 }, thickness: 4, color: C.border });
  const steps = [['2026', 'Signposts', 'and the river path survey'], ['2027', 'Railway loop', 'opens in the summer'], ['2028', 'Benches', 'and a printed trail map']];
  steps.forEach(([yr, a, b], i) => {
    const x = 110 + i * 330;
    p.drawCircle({ x, y: 260, size: 16, color: gradientAt(i / 2) });
    p.drawText(yr, { x: x - 22, y: 300, size: 22, font: fonts.bold, color: C.text });
    p.drawText(a, { x: x - 22, y: 212, size: 17, font: fonts.bold, color: C.text });
    p.drawText(b, { x: x - 22, y: 190, size: 13, font: fonts.regular, color: C.subtle });
  });
  num(p, 5);

  // 6: thanks
  p = add();
  rect(p, 0, 0, W, H, C.navy);
  brandTile(p, 64, 340, 84);
  p.drawText('Thank you', { x: 64, y: 240, size: 48, font: fonts.bold, color: C.white });
  p.drawText('Questions and ideas: write them on the slide with the editor’s sticky notes.', { x: 64, y: 196, size: 16, font: fonts.regular, color: hex('#CBD5E1') });
  p.drawText('Made with pdf-lib for the Inkvero playground. Kestrel Valley is invented.', { x: 64, y: 60, size: 11, font: fonts.italic, color: hex('#94A3B8') });
  num(p, 6);
  await save(doc, 'slides.pdf');
}

await welcome();
await form();
await annotated();
await scan();
await contract();
await report();
await slides();

// a quick check that every file parses again
for (const name of ['welcome', 'form', 'annotated', 'scan', 'contract', 'report', 'slides']) {
  const d = await PDFDocument.load(readFileSync(path.join(out, `${name}.pdf`)));
  if (!d.getPageCount()) throw new Error(`${name}.pdf has no pages`);
}
