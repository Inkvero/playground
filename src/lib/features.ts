// The capability list of the Features page and the home page's feature grid. The wording follows the library's
// docs/features.md, and the "Good to know" notes its docs/known-limits.md: keep them in step when those change.
import type { SampleId } from './samples';

export interface FeatureGroup {
  id: string;
  title: string;
  /** Brand feature icon (src/assets/feature-icons). */
  icon: string;
  summary: string;
  items: string[];
  /** The sample to try it with, and where (the viewer for reading features, the editor for the rest). */
  sample: SampleId;
  route: '/viewer' | '/editor';
  /** In the viewer as well as the editor. */
  inViewer?: boolean;
  /** Notes from the known limits, for the features people rely on for security. */
  goodToKnow?: { title: string; text: string }[];
}

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'view',
    title: 'View',
    icon: 'search',
    summary: 'Continuous pages with zoom, thumbnails, bookmarks, a list of comments and search. This is all the viewer package contains, and the editor has it too.',
    items: [
      'Scroll through all pages, zoom in and out, fit to width or to the page',
      'Thumbnails, the document’s bookmarks and every comment in page order',
      'Search across the document and step through the matches',
      'Select and copy the document’s own text',
      'Print and download the original file',
      'Password-protected files open after asking for the password',
    ],
    sample: 'report',
    route: '/viewer',
    inViewer: true,
  },
  {
    id: 'annotate',
    title: 'Annotate',
    icon: 'annotate',
    summary: 'Add notes and mark-up, and work with the comments a PDF already has: reply to them, edit them, delete them, or turn them into objects you can move.',
    items: [
      'Sticky notes and “insert here” carets with a note',
      'Highlight, underline and strikeout',
      'Rectangles, ellipses, lines, arrows, freehand and check marks',
      'Reply to comments and edit their text; your name is asked once',
      '“Make editable” turns existing mark-up into editor objects',
    ],
    sample: 'annotated',
    route: '/editor',
  },
  {
    id: 'edit-text',
    title: 'Edit text',
    icon: 'text',
    summary: 'Turn a line of the document (or with Alt, a whole paragraph) into a text box set in the document’s own font, or find and replace across all pages.',
    items: [
      'Edit text: a line or paragraph becomes an editable text box',
      'Find and replace (Ctrl+H) in the text and in text form fields',
      'Add text boxes, images (also by pasting), links and shapes',
      'Liberation fonts for Latin, Greek and Cyrillic; only the letters used are embedded',
      'Undo and redo for every change',
    ],
    sample: 'welcome',
    route: '/editor',
    goodToKnow: [
      {
        title: 'Cover is not redaction',
        text: 'Edit text and the Cover method of find and replace paint over the original, which stays in the file underneath. To remove text, use Rewrite text or Redact.',
      },
    ],
  },
  {
    id: 'pages',
    title: 'Pages',
    icon: 'organize',
    summary: 'Rearrange, crop and straighten pages, combine documents, split them up again, and number them.',
    items: [
      'Rotate, move, delete and insert pages; drag thumbnails to reorder',
      'Crop a page, and reset the crop',
      'Add the pages of another PDF, or images as pages',
      'Extract a range, or split by ranges, every N pages or at bookmarks (as a ZIP)',
      'Headers, footers, page numbers and a text or picture watermark',
    ],
    sample: 'report',
    route: '/editor',
  },
  {
    id: 'forms',
    title: 'Forms',
    icon: 'forms',
    summary: 'Fill forms in place and add your own fields. A form’s standard calculations and number formats update while you type; its scripts are never run.',
    items: [
      'Text, multi-line, checkbox, radio, dropdown and list fields',
      'Add fields, and make a text field the sum, product, average, minimum or maximum of others',
      'Standard calculations (sum, product, average, min, max, simple arithmetic) update live',
      'Number, percent, date, time and special formats, and range hints',
      'Tab and Shift+Tab follow the reading order, also in the saved file',
    ],
    sample: 'form',
    route: '/editor',
  },
  {
    id: 'redact',
    title: 'Redact',
    icon: 'redact',
    summary: 'Draw boxes over what must go, then apply them. Under each box the text, image pixels, annotations and form fields are removed from the file, and the box is painted black.',
    items: [
      'Removes text from the file, including invisible OCR text',
      'Blanks the image pixels under the box',
      'Removes the annotations and form fields it touches',
      'Optionally also removes document properties, metadata, attachments and scripts',
      'Afterwards lists bookmarks, field values and comments that still contain a removed word',
    ],
    sample: 'contract',
    route: '/editor',
    goodToKnow: [
      {
        title: 'What redaction does not hide',
        text: 'The rest of the line does not move, so the layout still shows how wide the removed text was. Letters a box only grazes stay. Bookmarks, named destinations, page labels and form-field scripts are never changed. Until the document is closed, undo brings redacted content back.',
      },
    ],
  },
  {
    id: 'sign-protect',
    title: 'Sign and protect',
    icon: 'protect',
    summary: 'Sign with your own certificate file, place a picture of your handwritten signature, or download a copy protected with a password.',
    items: [
      'Download signed… with a .p12 / .pfx certificate: RSA, or EC on P-256, P-384 and P-521',
      'Invisible, or with a small visible box on a page',
      'A Signed chip shows whether existing signatures still match the file',
      'Signature pictures: draw, type or import; up to 10 kept in this browser',
      'Download with password… saves an AES-256 encrypted copy',
    ],
    sample: 'contract',
    route: '/editor',
    goodToKnow: [
      {
        title: 'Signatures',
        text: 'Written as adbe.pkcs7.detached, not PAdES, with the computer’s clock as signing time and no timestamp or revocation data. The Signed chip checks integrity only: it does not tell who the signer is.',
      },
      {
        title: 'Passwords',
        text: 'A protected file is decrypted when it is opened, so its permission restrictions are not enforced, and it is saved without a password unless you choose Download with password… While there are unsaved changes, the recovery copy in the browser holds the decrypted file.',
      },
    ],
  },
  {
    id: 'ocr',
    title: 'OCR and scans',
    icon: 'ocr',
    summary: 'Straighten tilted scans and recognise their text, so they can be searched and selected. Recognition runs on your computer.',
    items: [
      'Deskew one page or all: detected automatically, by a slider, or along a line of text',
      'Recognise text in English and German, one page or all',
      'The text is added as an invisible layer under the scan',
      'The engine and language data are served with the site; nothing is fetched from elsewhere',
    ],
    sample: 'scan',
    route: '/editor',
    goodToKnow: [
      {
        title: 'Limits',
        text: 'English and German only, and a sideways scan must be rotated upright first. A browser loads about 8 MB of engine and language data the first time OCR runs.',
      },
    ],
  },
  {
    id: 'export',
    title: 'Export',
    icon: 'convert',
    summary: 'Save the edited PDF, or hand it to your app instead of downloading it. Pages can also be saved as pictures.',
    items: [
      'Download, or receive the bytes in your app with onSave',
      'Export pages as PNG or JPEG at 72, 150 or 300 dpi (a ZIP for several pages)',
      'Download reduced size: images drawn larger than shown get fewer pixels',
      'Print, extract and split',
    ],
    sample: 'slides',
    route: '/editor',
  },
];
