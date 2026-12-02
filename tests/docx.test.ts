import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import { check, PACKS } from '../src/core/index.js';
import { docxBuffer } from '../src/export/docx.js';
import type { CheckSettings } from '../src/core/types.js';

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
