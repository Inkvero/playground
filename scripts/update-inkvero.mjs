// Re-packs @inkvero/pdf-viewer and @inkvero/pdf-editor from a checkout of the library repository into vendor/,
// points package.json at the new tarballs and refreshes package-lock.json.
//
//   npm run update-inkvero                       # library checkout in ../inkvero
//   npm run update-inkvero -- /path/to/inkvero   # or anywhere else (or set INKVERO_REPO)
//   npm run update-inkvero -- --no-build         # pack the packages as they are built now
//
// Temporary: once the packages are published on npm, the dependencies become plain versions and this script and
// vendor/ go away.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const repo = path.resolve(root, args.find((a) => !a.startsWith('--')) ?? process.env.INKVERO_REPO ?? '../inkvero');
const vendor = path.join(root, 'vendor');
const PACKAGES = ['@inkvero/pdf-viewer', '@inkvero/pdf-editor'];
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (cwd, ...cmd) => execFileSync(npm, cmd, { cwd, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' });

if (!existsSync(path.join(repo, 'packages', 'pdf-editor', 'package.json'))) {
  console.error(`update-inkvero: no Inkvero checkout at ${repo} (pass its path, or set INKVERO_REPO)`);
  process.exit(1);
}

if (!args.includes('--no-build')) {
  console.log(`Building the packages in ${repo} …`);
  run(repo, 'run', 'build:packages');
}

console.log('Packing …');
const packed = JSON.parse(run(repo, 'pack', '--json', '--pack-destination', vendor, ...PACKAGES.flatMap((p) => ['-w', p])));
const files = new Map(packed.map((p) => [p.name, p.filename]));
for (const name of PACKAGES) if (!files.has(name)) throw new Error(`npm pack did not produce ${name}`);

// remove tarballs of other versions
const keep = new Set(files.values());
for (const f of readdirSync(vendor)) if (f.endsWith('.tgz') && !keep.has(f)) rmSync(path.join(vendor, f));

// package.json: point the dependencies at the new files
const pkgPath = path.join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
for (const name of PACKAGES) pkg.dependencies[name] = `file:vendor/${files.get(name)}`;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

// package-lock.json: forget the old entries, so npm records the new tarballs' integrity (a re-pack can keep the
// version number while the contents change)
const lockPath = path.join(root, 'package-lock.json');
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
for (const name of PACKAGES) delete lock.packages[`node_modules/${name}`];
writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
for (const name of PACKAGES) rmSync(path.join(root, 'node_modules', name), { recursive: true, force: true });

console.log('Installing …');
run(root, 'install', '--no-audit', '--no-fund');
for (const name of PACKAGES) console.log(`  ${name} -> vendor/${files.get(name)}`);
console.log('Done. `npm run dev` copies the new runtime files into a new public/inkvero/<key>/ folder.');
