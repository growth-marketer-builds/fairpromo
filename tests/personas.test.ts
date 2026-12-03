import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

// Fresh copy written as a marketer would, never seen during rule writing (December 2026).
const base: CheckSettings = { contentType: 'landing-page', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: ['website'], packs: [] };
const ids = (text: string, s: Partial<CheckSettings>) =>
  check(text, PACKS, { ...base, ...s, packs: s.packs ?? PACKS.filter((p) => p.jurisdictions.some((j) => (s.countries ?? base.countries).includes(j))).map((p) => p.id) }).findings.map((f) => f.ruleId);

describe('fresh persona copy', () => {
  it('UK: low risk, kept safe, never worry and a percentage over the last two years', () => {
    expect(ids('Fennick Invest is a low-risk way to build wealth.', {})).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('Your coins are kept safe in cold storage.', {})).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('It rebalances automatically, so you never have to worry.', {})).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('Bitcoin has gone up more than 100% in the last two years.', {})).toContain('uk-fca/past-performance-warning');
  });
  it('UK: a risk-rated portfolio name is not a safety claim', () => {
    expect(ids('Our lower-risk portfolio holds more bonds than shares.', {})).not.toContain('uk-fca/guaranteed-protected-secure');
  });
  it('US: low risk, never worry and beating the market', () => {
    const us = { countries: ['US'], packs: ['us-finra'] };
    expect(ids('A low-risk way to build wealth.', us)).toContain('us-finra/promissory-claims');
    expect(ids('Let our AI do the rest, so you never have to worry.', us)).toContain('us-finra/promissory-claims');
    expect(ids('Our balanced portfolio returned 9.4% last year, beating the market.', us)).toContain('us-finra/comparison-differences');
  });
});
