// Copies the runtime files of the Inkvero components into public/inkvero/<key>/ with the packages' own
// `inkvero-copy-assets` command, and removes folders left over from earlier versions. Runs before `dev` and
// `build`; the folder is git-ignored.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetsKey } from './assets-key.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const base = path.join(root, 'public', 'inkvero');
const key = assetsKey();
const target = path.join(base, key);

mkdirSync(base, { recursive: true });
for (const entry of readdirSync(base)) {
  if (entry !== key) rmSync(path.join(base, entry), { recursive: true, force: true });
}
if (existsSync(path.join(target, 'pdfjs', 'pdf.worker.min.mjs')) && !process.argv.includes('--force')) {
  console.log(`inkvero assets: public/inkvero/${key}/ is up to date`);
} else {
  const bin = path.join(root, 'node_modules', '@inkvero', 'pdf-editor', 'bin', 'copy-assets.mjs');
  execFileSync(process.execPath, [bin, path.relative(root, target), '--lang', 'eng,deu'], { cwd: root, stdio: 'inherit' });
}
