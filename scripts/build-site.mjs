// Builds the demo page into site/build: one small app bundle, with Word, PDF and file readers
// split out so they load only when someone uses them.
import { build } from 'esbuild';
import { copyFileSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'site', 'build');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: { app: join(root, 'site', 'src', 'main.ts') },
  outdir: out,
  bundle: true,
  splitting: true,
  format: 'esm',
  platform: 'browser',
  target: ['es2022'],
  minify: true,
  sourcemap: false,
  chunkNames: 'chunks/[name]-[hash]',
  define: { 'process.env.NODE_ENV': '"production"', global: 'globalThis' },
  legalComments: 'none',
  logLevel: 'warning',
});

for (const f of ['index.html', 'styles.css', 'logo.svg']) copyFileSync(join(root, 'site', f), join(out, f));
cpSync(join(root, 'site', 'fonts'), join(out, 'fonts'), { recursive: true });
copyFileSync(join(root, 'docs', 'images', 'social-preview.png'), join(out, 'social-preview.png'));
copyFileSync(join(root, 'node_modules', 'pdfjs-dist', 'build', 'pdf.worker.min.mjs'), join(out, 'pdf.worker.min.mjs'));
console.log('Built the demo into site/build.');
