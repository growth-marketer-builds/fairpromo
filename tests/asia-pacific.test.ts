import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'social-post',
  audience: 'retail',
  countries: ['SG'],
  excludedCountries: [],
  channels: ['public-social'],
  packs: ['sg-mas'],
};

function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...base, ...settings }).findings.map((f) => f.ruleId);
}

const sg: Partial<CheckSettings> = { countries: ['SG'], packs: ['sg-mas'] };
const hk: Partial<CheckSettings> = { countries: ['HK'], packs: ['hk-sfc'] };
const au: Partial<CheckSettings> = { countries: ['AU'], packs: ['au-asic'] };

describe('asia pacific: packs picked by country', () => {
  it('runs one pack for each country', () => {
    const all = PACKS.map((p) => p.id);
    expect(packsForCountries(['SG'], all)).toContain('sg-mas');
    expect(packsForCountries(['HK'], all)).toContain('hk-sfc');
    expect(packsForCountries(['AU'], all)).toContain('au-asic');
  });
});

describe('sg-mas: Singapore', () => {
  it('flags risk-free claims and the missing statements on a fund ad', () => {
    const found = ids('Our fund returned 9% last year. Risk-free returns for your savings.', sg);
    expect(found).toContain('sg-mas/no-risk-guarantee');
    expect(found).toContain('sg-mas/past-performance');
    expect(found).toContain('sg-mas/not-reviewed-statement');
  });

  it('accepts a fund ad with both statements', () => {
    const text = [
      'The Merrowfin Asia Bond Fund returned 6.1% in 2025.',
      'The information shown is historical. Past performance is not indicative of future performance.',
      'This advertisement has not been reviewed by the Monetary Authority of Singapore.',
    ].join('\n');
    expect(ids(text, sg)).toEqual([]);
  });

  it('flags crypto copy that plays down risk once, and sign-up rewards', () => {
    const found = ids('Trade bitcoin in minutes. Easy profits, no risk. Sign up and get $50 in BTC.', sg);
    expect(found).toContain('sg-mas/dpt-trivialise-risk');
    expect(found).toContain('sg-mas/dpt-incentives');
    expect(found).not.toContain('sg-mas/no-risk-guarantee');
  });

  it('catches a guarantee placed after the return, and leaves crypto-only copy without the fund statement', () => {
    expect(ids('Earn 5% APY on bitcoin, guaranteed.', sg)).toContain('sg-mas/dpt-trivialise-risk');
    expect(ids('Only invest what you can afford to lose. Crypto prices can fall sharply.', sg)).not.toContain('sg-mas/not-reviewed-statement');
  });

  it('reminds crypto ads that public marketing is not allowed', () => {
    expect(ids('Trade bitcoin on Merrowfin.', { ...sg, contentType: 'ad' })).toContain('sg-mas/dpt-public-marketing');
  });
});

describe('hk-sfc: Hong Kong', () => {
  it('flags "cannot lose" and the missing fund warnings', () => {
    const found = ids('The Lumenwick Asia Fund is SFC-authorised and returned 11% last year. You cannot lose.', hk);
    expect(found).toContain('hk-sfc/cannot-lose');
    expect(found).toContain('hk-sfc/investment-involves-risk');
    expect(found).toContain('hk-sfc/past-performance');
    expect(found).toContain('hk-sfc/authorisation-not-recommendation');
  });

  it('accepts a fund ad with the three statements', () => {
    const text = [
      'The Lumenwick Asia Fund is SFC-authorised and returned 11% in 2025.',
      'Investment involves risk. Read the offering document for further details, including the risk factors.',
      'Past performance information is not indicative of future performance.',
      'SFC authorisation is not a recommendation or endorsement of the fund, and does not imply official recommendation.',
    ].join('\n');
    expect(ids(text, hk)).toEqual([]);
  });

  it('leaves service promises and planning tools alone', () => {
    expect(ids('We promise to reply within one business day.', hk)).toEqual([]);
    expect(ids('Try our secure income planning tool.', hk)).toEqual([]);
  });

  it('flags a trading platform pushing one coin, not the platform in general', () => {
    expect(ids('Buy BTC now on Harbourkite.', hk)).toContain('hk-sfc/va-specific-asset-ad');
    expect(ids('Now listing: $KORA.', hk)).toContain('hk-sfc/va-specific-asset-ad');
    expect(ids('Harbourkite is a licensed virtual asset trading platform in Hong Kong.', hk)).not.toContain('hk-sfc/va-specific-asset-ad');
  });
});

describe('au-asic: Australia', () => {
  it('flags free, one fee, suits everyone and terms left to a link', () => {
    const found = ids('Free trading on Wattlebay. Just one low fee. Suitable for everyone. Terms in the link in bio.', au);
    expect(found).toContain('au-asic/free');
    expect(found).toContain('au-asic/only-one-fee');
    expect(found).toContain('au-asic/suits-everyone');
    expect(found).toContain('au-asic/warning-behind-link');
  });

  it('accepts "$0 brokerage" when the other costs are named', () => {
    expect(ids('$0 brokerage on US shares. Other fees and costs apply, including foreign exchange fees.', au)).not.toContain('au-asic/free');
  });

  it('asks for the past performance warning and returns after fees', () => {
    const found = ids('Our super fund returned 9.2% last year.', au);
    expect(found).toContain('au-asic/past-performance');
    expect(found).toContain('au-asic/returns-net-of-fees');
    const fixed = 'Our super fund returned 9.2% last year. Returns are shown after fees and costs. Past performance is not indicative of future performance.';
    expect(ids(fixed, au)).toEqual([]);
  });

  it('leaves courses, open invitations and event details alone', () => {
    expect(ids('Join our free investing course this Saturday.', au)).toEqual([]);
    expect(ids('Great for anyone starting out with a small balance.', au)).toEqual([]);
    expect(ids('See the comments for details of our next event.', au)).toEqual([]);
  });

  it('flags guarantees but not a guarantee given by a named bank', () => {
    expect(ids('Guaranteed returns of 7% a year.', au)).toContain('au-asic/safety-guarantee');
    expect(ids('Deposits are guaranteed by the Australian Government under the Financial Claims Scheme.', au)).not.toContain('au-asic/safety-guarantee');
  });
});
