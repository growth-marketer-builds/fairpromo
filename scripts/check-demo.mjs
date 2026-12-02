// Opens the built demo in a real browser at desktop and phone sizes, runs every sample, tries every
// export and the sign-off flow, checks for console errors and horizontal scrolling, and runs axe for
// WCAG 2.2 AA. Needs Playwright with Chromium installed. Run `npm run build:site` first.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const siteDir = join(root, 'site', 'build');
const axePath = require.resolve('axe-core/axe.min.js');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is not installed. Install it with: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try {
    const file = join(siteDir, path === '/' || path === '\\' ? 'index.html' : path);
    if (!file.startsWith(siteDir)) throw new Error('outside the site');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const problems = [];
const browser = await chromium.launch();
for (const [name, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  for (const colorScheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport, colorScheme, acceptDownloads: true, bypassCSP: false });
    const page = await ctx.newPage();
    const where = `${name} ${colorScheme}`;
    page.on('console', (m) => m.type() === 'error' && problems.push(`${where}: console error ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`${where}: page error ${e.message}`));
    await page.goto(url);
    await page.waitForSelector('.finding');

    for (const id of await page.$$eval('.sample', (b) => b.map((x) => x.dataset.id))) {
      await page.click(`.sample[data-id="${id}"]`);
      const count = await page.locator('.finding').count();
      if (count === 0) problems.push(`${where}: sample ${id} shows no findings`);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
      if (wide) problems.push(`${where}: sample ${id} scrolls sideways`);
    }

    for (const button of ['#export-docx', '#export-json']) {
      const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
      if (!d.suggestedFilename()) problems.push(`${where}: ${button} gave no file`);
    }
    for (const [n, r] of [['Test Writer', 'Content lead'], ['Test Checker', 'Compliance'], ['Test Counsel', 'Legal']]) {
      await page.fill('#reviewer', n);
      await page.fill('#role', r);
      await page.click('#signoff button[type=submit]');
      await page.waitForTimeout(100);
    }
    if (!(await page.textContent('#log-status')).includes('Log intact')) problems.push(`${where}: approval log not intact`);
    for (const button of ['#export-pdf', '#export-csv']) {
      const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
      if (!d.suggestedFilename()) problems.push(`${where}: ${button} gave no file`);
    }
    await ctx.close();

    // axe needs to inject a script, which the page's own security policy rightly blocks.
    const axeCtx = await browser.newContext({ viewport, colorScheme, bypassCSP: true });
    const axePage = await axeCtx.newPage();
    await axePage.goto(url);
    await axePage.waitForSelector('.finding');
    await axePage.addScriptTag({ path: axePath });
    const violations = await axePage.evaluate(async () =>
      // eslint-disable-next-line no-undef
      (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(
        (v) => `${v.id}: ${v.nodes.length} element(s)`,
      ),
    );
    for (const v of violations) problems.push(`${where}: accessibility ${v}`);
    await axeCtx.close();
    console.log(`Checked ${where}.`);
  }
}
await browser.close();
server.close();

if (problems.length) {
  console.error(`Demo check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('Demo check passed: every sample, export and sign-off step works, no console errors, no sideways scrolling, no axe violations.');
