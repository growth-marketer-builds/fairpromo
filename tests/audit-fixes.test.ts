import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';

// Lines from the 6 December 2026 audit: harmless uses of "guarantee" that were flagged, and claims that slipped
// through or were filed under the wrong rule. Each is a single line, read as a UK retail ad.

const ids = (text: string) =>
  check(text, PACKS, { contentType: 'ad', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: [] }).findings.map(
    (f) => f.ruleId,
  );

describe('audit fixes, 6 December', () => {
  it('leaves "guarantee" alone when the sentence is not about money or a product', () => {
    for (const t of [
      'We guarantee our support team replies within 2 hours.',
      'Your satisfaction is guaranteed or we refund the subscription fee.',
      'Guaranteed parking for event guests.',
    ])
      expect(ids(t), t).not.toContain('uk-fca/guaranteed-protected-secure');
  });

  it('still flags "guaranteed" said of money, returns or a product', () => {
    for (const t of [
      'Guaranteed returns of 8% a year.',
      'Guaranteed income every month from our bond.',
      'Our fund is guaranteed to grow.',
      'Bitcoin. Guaranteed.',
      'Guaranteed to double your money.',
    ])
      expect(ids(t), t).toContain('uk-fca/guaranteed-protected-secure');
  });

  it('flags "the easiest way to buy" as a comparison', () => {
    expect(ids('Meet the easiest way to buy bitcoin in the UK.')).toContain('uk-fca/comparisons-rankings');
    expect(ids('Quarrow is the cheapest place to trade shares.')).toContain('uk-fca/comparisons-rankings');
  });

  it('flags winning told as a rule', () => {
    expect(ids('Our clients always make money.')).toContain('uk-fca/promised-returns');
    expect(ids('Velmora members consistently profit, month after month.')).toContain('uk-fca/promised-returns');
    expect(ids('We always make it easy to open an account.')).not.toContain('uk-fca/promised-returns');
  });

  it('reads "the safest asset" as a safety claim, not only a comparison', () => {
    expect(ids('Bitcoin is the safest asset in the world.')).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids("It's the safest place for your money.")).toContain('uk-fca/guaranteed-protected-secure');
  });

  it('does not ask for a credit example when a bare rate says nothing about borrowing', () => {
    expect(ids('Fifteen percent a year, paid monthly.')).not.toContain('uk-fca-credit/representative-example');
    expect(ids('Borrow £5,000 at 9.9% a year.')).toContain('uk-fca-credit/representative-example');
    expect(ids('Loans from 6.9% APR.')).toContain('uk-fca-credit/representative-example');
  });
});
