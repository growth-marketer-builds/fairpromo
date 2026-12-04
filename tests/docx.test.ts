import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { applyFixes, check, insertAfterLine, PACKS } from '../src/core/index.js';
import type { Revision } from '../src/core/index.js';
import { docxBuffer } from '../src/export/docx.js';
import type { CheckSettings, Finding } from '../src/core/types.js';

const settings: CheckSettings = {
  contentType: 'landing-page',
  audience: 'retail',
  countries: ['GB'],
  excludedCountries: [],
  channels: ['website'],
  packs: ['uk-fca'],
};

async function parts(text: string, revisions = [] as { line: number; start: number; end: number; replacement: string }[]) {
  const report = check(text, PACKS, settings);
  const zip = await JSZip.loadAsync(await docxBuffer(text, report, { revisions, date: new Date('2026-12-02T09:00:00Z') }));
  return {
    report,
    doc: await zip.file('word/document.xml')!.async('string'),
    comments: await zip.file('word/comments.xml')!.async('string'),
  };
}

describe('Word export', () => {
  it('adds one comment per finding plus a summary with the disclaimer', async () => {
    const { report, comments } = await parts('Buy bitcoin today. It is risk-free.');
    const count = (comments.match(/<w:comment /g) ?? []).length;
    expect(count).toBe(report.findings.length + 1);
    expect(comments).toContain('not legal advice');
    expect(comments).toContain('COBS');
  });

  it('adds missing risk warnings as tracked insertions', async () => {
    const { doc } = await parts('Buy bitcoin today.');
    expect(doc).toMatch(/<w:ins [^>]*w:author="PromoProof"/);
    expect(doc).toContain('prepared to lose all the money you invest');
  });

  it('shows an accepted rewrite as a tracked deletion and insertion', async () => {
    const text = 'Our fund is risk-free.';
    const start = text.indexOf('risk-free');
    const { doc } = await parts(text, [{ line: 0, start, end: start + 9, replacement: 'high risk' }]);
    expect(doc).toMatch(/<w:del [^>]*>.*<w:delText[^>]*>risk-free<\/w:delText>/s);
    expect(doc).toMatch(/<w:ins [^>]*>.*high risk/s);
  });

  it('keeps every line of the original text', async () => {
    const text = 'First line.\n\nThird line with symbols & < >.';
    const { doc } = await parts(text);
    expect(doc).toContain('First line.');
    expect(doc).toContain('Third line with symbols &amp; &lt; &gt;.');
  });
});

describe('Word export after fixes', () => {
  it('marks fixed findings, puts the crypto warning first and names PromoProof as last editor', async () => {
    const text = 'Line one about our app.\nBuy bitcoin today. It is risk-free.';
    const report = check(text, PACKS, settings);
    const risk = report.findings.find((f) => f.ruleId === 'uk-fca/risk-free-language')!;
    const zip = await JSZip.loadAsync(
      await docxBuffer(text, report, { resolved: (f) => f === risk, date: new Date('2026-12-02T09:00:00Z') }),
    );
    const comments = await zip.file('word/comments.xml')!.async('string');
    const doc = await zip.file('word/document.xml')!.async('string');
    const core = await zip.file('docProps/core.xml')!.async('string');
    expect(comments).toContain('Fixed in this draft: Claim that an investment has no risk');
    expect(comments).toContain('checked 2 December 2026');
    expect(comments).not.toContain('Must fix: Claim that an investment has no risk');
    // The prescribed crypto warning is inserted before the first line of the copy.
    expect(doc.indexOf('prepared to lose all the money')).toBeLessThan(doc.indexOf('Line one about our app'));
    expect(core).toContain('<cp:lastModifiedBy>PromoProof</cp:lastModifiedBy>');
  });
});

describe('Word export placement in emails', () => {
  it('puts the crypto warning under the Subject line', async () => {
    const text = 'Subject: Stake ETH today\nStake ETH with Example Exchange.';
    const report = check(text, PACKS, { ...settings, contentType: 'email' });
    const zip = await JSZip.loadAsync(await docxBuffer(text, report, { date: new Date('2026-12-02T09:00:00Z') }));
    const doc = await zip.file('word/document.xml')!.async('string');
    const subject = doc.indexOf('Subject: Stake ETH today');
    const warning = doc.indexOf('prepared to lose all the money');
    expect(subject).toBeLessThan(warning);
    expect(warning).toBeLessThan(doc.indexOf('Stake ETH with Example Exchange'));
  });
});

// What Word shows after "Accept all changes": tracked insertions kept, tracked deletions gone.
function acceptedText(doc: string): string {
  const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const paras = [...doc.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)].map((m) => m[1]!.replace(/<w:del\s[\s\S]*?<\/w:del>/g, ''));
  return paras.map((p) => [...p.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((m) => decode(m[1]!)).join('')).join('\n');
}

describe('Word export matches the signed text', () => {
  const text = 'Subject: Meet our app\nBuy bitcoin today. It is risk-free.\nSee you soon.';

  async function accepted(added: (f: Finding) => boolean, revisions: Revision[] = []) {
    const report = check(text, PACKS, settings);
    const zip = await JSZip.loadAsync(await docxBuffer(text, report, { revisions, added }));
    return { report, doc: acceptedText(await zip.file('word/document.xml')!.async('string')) };
  }

  it('adds nothing the writer did not add', async () => {
    const { report, doc } = await accepted(() => false);
    expect(report.findings.some((f) => f.insert)).toBe(true);
    expect(doc).toBe(text);
  });

  it('gives the same text as the page once every change is accepted', async () => {
    const report = check(text, PACKS, settings);
    const chosen = report.findings.find((f) => f.insert)!;
    const start = text.split('\n')[1]!.indexOf('risk-free');
    const revisions = [{ line: 1, start, end: start + 9, replacement: 'high risk' }];
    const { doc } = await accepted((f) => f === chosen || f.ruleId === chosen.ruleId, revisions);
    const fixed = applyFixes(text, revisions, [{ after: insertAfterLine(chosen, text.split('\n')[0]), text: chosen.insert! }]).text;
    expect(doc).toBe(fixed);
    expect(doc).toContain('high risk');
    expect(doc).not.toContain('risk-free');
  });
});
