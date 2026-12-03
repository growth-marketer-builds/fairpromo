import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'social-post',
  audience: 'retail',
  countries: ['CA'],
  excludedCountries: [],
  channels: ['public-social'],
  packs: ['ca-ciro'],
};

function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...base, ...settings }).findings.map((f) => f.ruleId);
}

const STABLECOIN =
  'Although the term "stablecoin" is commonly used, there is no guarantee that the asset will maintain a stable value in relation to the value of the reference asset when traded on secondary markets or that the reserve of assets, if there is one, will be adequate to satisfy all redemptions.';

describe('ca-ciro: picked for Canada', () => {
  it('runs for Canada only', () => {
    const all = PACKS.map((p) => p.id);
    expect(packsForCountries(['CA'], all)).toContain('ca-ciro');
    expect(packsForCountries(['US'], all)).not.toContain('ca-ciro');
  });
});

describe('ca-ciro: CIRO rules on sales communications', () => {
  it('flags promised results and safety claims', () => {
    const found = ids('Guaranteed growth, your money is safe. The Northcairn Balanced Fund will rise 10% next year.');
    expect(found).toContain('ca-ciro/promise-of-results');
    expect(found).toContain('ca-ciro/misleading-safety');
  });

  it('asks for a forecast to be labelled, and accepts it once labelled', () => {
    expect(ids('Rates will fall in 2027, so now is the time to lock in.')).toContain('ca-ciro/unlabelled-forecast');
    expect(ids('In our opinion, rates will fall in 2027.')).not.toContain('ca-ciro/unlabelled-forecast');
    expect(ids('The TSX will hit 30,000 next year, and you could profit.')).toContain('ca-ciro/unlabelled-forecast');
  });

  it('does not treat "not a guarantee" as a promise', () => {
    expect(ids('Distributions are not guaranteed and may change.')).not.toContain('ca-ciro/promise-of-results');
  });
});

describe('ca-ciro: NI 81-102 fund performance', () => {
  it('flags one good year shown alone', () => {
    expect(ids('The Northcairn Balanced Fund returned 14% last year.')).toContain('ca-ciro/fund-standard-periods');
  });

  it('does not accept the 1 and 3 year figures alone', () => {
    expect(ids('Northcairn Balanced Fund returned 14% last year. 1-year 14.0%, 3-year 7.2%.')).toContain('ca-ciro/fund-standard-periods');
  });

  it('accepts the standard periods', () => {
    const text = 'Northcairn Balanced Fund, Series A, annual compound returns to 31 December 2025: 1-year 14.0%, 3-year 7.2%, 5-year 6.1%, 10-year 5.8%.';
    expect(ids(text)).not.toContain('ca-ciro/fund-standard-periods');
  });
});

describe('ca-ciro: CSA crypto trading platform notices', () => {
  it('flags a claim of regulator approval', () => {
    expect(ids('Northcairn is approved by the OSC to sell crypto.')).toContain('ca-ciro/crypto-approval-claim');
  });

  it('asks for the stablecoin statement and accepts the exact wording', () => {
    expect(ids('Hold NCUSD, our stablecoin, on the Northcairn app.')).toContain('ca-ciro/stablecoin-statement');
    expect(ids(`Hold NCUSD, our stablecoin, on the Northcairn app.\n${STABLECOIN}`)).not.toContain('ca-ciro/stablecoin-statement');
  });

  it('flags fear of missing out in crypto copy, not a learning hub', () => {
    expect(ids("Bitcoin is moving. Don't get left behind!")).toContain('ca-ciro/crypto-unbalanced-claims');
    expect(ids('Northcairn Academy is the best place to learn about crypto.')).not.toContain('ca-ciro/crypto-unbalanced-claims');
  });
});
