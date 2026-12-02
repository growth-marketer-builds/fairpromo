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

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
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
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
const step = (page) => page.$eval('section.step:not([hidden])', (s) => s.dataset.step);

for (const [name, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
  for (const colorScheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport, colorScheme, acceptDownloads: true });
    const page = await ctx.newPage();
    const where = `${name} ${colorScheme}`;
    page.on('console', (m) => m.type() === 'error' && problems.push(`${where}: console error ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`${where}: page error ${e.message}`));
    await page.goto(url);
    await page.waitForSelector('.example');
    // The page is paper for everyone, even on a device set to dark; the dark page is opt-in.
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    if (bg !== 'rgb(246, 243, 236)') problems.push(`${where}: the page did not open on paper (${bg})`);
    if (colorScheme === 'dark') await page.click('#theme');
    if (await wide(page)) problems.push(`${where}: step 1 scrolls sideways`);

    // Every example goes straight to its results.
    const ids = await page.$$eval('.example', (b) => b.map((x) => x.dataset.id));
    for (const id of ids) {
      await page.click('#stepper li:first-child button');
      if (!(await page.isVisible(`.example[data-id="${id}"]`))) await page.click('.more-examples summary');
      await page.click(`.example[data-id="${id}"]`);
      if ((await step(page)) !== '3') problems.push(`${where}: example ${id} did not open the results`);
      if ((await page.locator('.item').count()) === 0) problems.push(`${where}: example ${id} shows nothing to fix`);
      if (await wide(page)) problems.push(`${where}: example ${id} scrolls sideways`);
    }

    // One-click fixes: swapping in the prescribed crypto warning clears it and the checks it satisfies.
    await page.click('#stepper li:first-child button');
    await page.click('.example[data-id="lena-post"]');
    await page.locator('details.item:has(.item-title:has-text("reworded")) > summary').click();
    await page.click('details.item[open] button:has-text("Swap it in for me")');
    if (!/2 of 7 done/.test(await page.textContent('#progress'))) problems.push(`${where}: swapping in the crypto warning did not clear two items and count the two it raised`);
    if (await page.isHidden('#raised')) problems.push(`${where}: a warning placed too low after a fix was not reported`);

    // A marked word opens its item in the list.
    await page.click('.doc mark >> nth=0');
    if ((await page.locator('details.item[open]').count()) === 0) problems.push(`${where}: selecting a marked word opened nothing`);

    // Own copy: paste, answer the questions, check.
    await page.click('#stepper li:first-child button');
    await page.fill('#editor', 'Guaranteed returns of 9% a year with zero risk. Join today.');
    await page.click('#to-2');
    if ((await step(page)) !== '2') problems.push(`${where}: Next did not open the questions`);
    if (await wide(page)) problems.push(`${where}: step 2 scrolls sideways`);
    // This copy gives no clue to its type, so the person has to pick one before the check runs.
    await page.click('#to-3');
    if ((await step(page)) !== '2') problems.push(`${where}: the check ran without a copy type`);
    await page.selectOption('#type', 'landing-page');
    await page.click('#to-3');
    if ((await step(page)) !== '3') problems.push(`${where}: Check my copy did not open the results`);
    if (!/to fix/.test(await page.textContent('#s3-h'))) problems.push(`${where}: own copy headline is wrong`);

    for (const button of ['#export-docx', '#export-json']) {
      const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
      if (!d.suggestedFilename()) problems.push(`${where}: ${button} gave no file`);
    }

    await page.click('#to-4');
    if (await wide(page)) problems.push(`${where}: step 4 scrolls sideways`);
    for (const [n, r] of [['Test Writer', 'Content lead'], ['Test Checker', 'Compliance'], ['Test Counsel', 'Legal']]) {
      await page.fill('#reviewer', n);
      await page.fill('#role', r);
      await page.fill('#comments', 'Test run: approving with open items to check the record.');
      await page.check('input[name="decision"][value="approve"]');
      await page.click('#signoff button[type=submit]');
      await page.waitForTimeout(100);
    }
    if (!(await page.textContent('#log-status')).includes('Record intact')) problems.push(`${where}: approval record not intact`);
    if ((await page.locator('.stages li.cleared').count()) !== 1) problems.push(`${where}: no cleared mark after three approvals`);
    for (const button of ['#export-pdf', '#export-csv']) {
      const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
      if (!d.suggestedFilename()) problems.push(`${where}: ${button} gave no file`);
    }

    // Easier reading must not break the layout.
    await page.click('#comfort');
    for (const n of ['1', '2', '3', '4']) {
      await page.click(`#stepper li:nth-child(${n}) button`);
      if (await wide(page)) problems.push(`${where}: step ${n} scrolls sideways in easier reading`);
    }
    await ctx.close();

    // axe needs to inject a script, which the page's own security policy rightly blocks.
    const axeCtx = await browser.newContext({ viewport, colorScheme, bypassCSP: true });
    const axePage = await axeCtx.newPage();
    await axePage.goto(url);
    await axePage.waitForSelector('.example');
    if (colorScheme === 'dark') {
      await axePage.click('#theme');
      await axePage.waitForTimeout(300); // let the colour change finish before measuring contrast
    }
    await axePage.addScriptTag({ path: axePath });
    const runAxe = async (label) => {
      const violations = await axePage.evaluate(async () =>
        // eslint-disable-next-line no-undef
        (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(
          (v) => `${v.id}: ${v.nodes.length} element(s) ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(', ')}`,
        ),
      );
      for (const v of violations) problems.push(`${where} ${label}: accessibility ${v}`);
    };
    await runAxe('step 1');
    await axePage.click(`.example[data-id="${ids[0]}"]`);
    await axePage.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await runAxe('step 3');
    await axePage.click('#stepper li:first-child button');
    await axePage.click('.example[data-id="lena-post"]');
    await axePage.locator('details.item:has(.item-title:has-text("reworded")) > summary').click();
    await axePage.click('details.item[open] button:has-text("Swap it in for me")');
    await axePage.click('details.item[open] button:has-text("Rewrite these words")');
    await axePage.click('details.item[open] button:has-text("Not an issue?")');
    await runAxe('step 3 after fixes');
    await axePage.click('[data-go="2"]');
    await axePage.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await runAxe('step 2');
    await axePage.click('#to-3');
    await axePage.click('#to-4');
    await runAxe('step 4');
    await axePage.click('#comfort');
    await runAxe('step 4 easier reading');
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
console.log('Demo check passed: every example, step, export and sign-off works, no console errors, no sideways scrolling, no axe violations.');
