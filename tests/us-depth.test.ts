// The US rules added on 4 December 2026 from the official SEC Marketing Rule and FINRA Rule 2210 texts.
import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'landing-page',
  audience: 'retail',
  countries: ['US'],
  excludedCountries: [],
  channels: ['website'],
  packs: ['us-sec', 'us-finra'],
};
const ids = (text: string, s: Partial<CheckSettings> = {}) => check(text, PACKS, { ...base, ...s }).findings.map((f) => f.ruleId);

describe('us-sec: rules added from the official Marketing Rule text', () => {
  it('asks who gave a rating and when', () => {
    expect(ids('Brackwell Advisers was rated the #1 wealth manager for retirees.')).toContain('us-sec/third-party-ratings');
    expect(ids('Brackwell is a top-rated financial adviser in Ohio.')).toContain('us-sec/third-party-ratings');
    expect(
      ids('Brackwell was rated a top wealth manager by Ledgerline Review in 2025, for the 2024 calendar year. Brackwell paid a fee to take part.'),
    ).not.toContain('us-sec/third-party-ratings');
  });

  it('flags performance said to be approved or reviewed by the SEC', () => {
    expect(ids('Our track record has been reviewed by the SEC.')).toContain('us-sec/performance-review-claim');
    expect(ids('SEC-verified performance since 2015.')).toContain('us-sec/performance-review-claim');
    expect(ids('Performance figures are verified by an independent accountant.')).not.toContain('us-sec/performance-review-claim');
  });

  it('flags cherry-picked accounts or holdings', () => {
    expect(ids('Our best performing client account returned 38% last year.')).toContain('us-sec/cherry-picked-performance');
    expect(ids('Our technology sleeve alone returned 41% in 2025.')).toContain('us-sec/cherry-picked-performance');
    expect(
      ids('Our technology sleeve returned 41% in 2025. The total portfolio returned 9% net of fees over the same period.'),
    ).not.toContain('us-sec/cherry-picked-performance');
  });

  it('asks for the source of performance from a previous firm', () => {
    expect(ids('At my previous firm, my portfolios returned 14% a year.')).toContain('us-sec/predecessor-performance');
    expect(
      ids('At my previous firm, my portfolios returned 14% a year. This performance was achieved at another firm, from accounts managed at Corvane Capital.'),
    ).not.toContain('us-sec/predecessor-performance');
  });
});

describe('us-finra: rules added from the official Rule 2210 text', () => {
  it('flags past recommendations that made money, in retail copy only', () => {
    expect(ids('Our last five picks returned 60% on average.')).toContain('us-finra/past-recommendations');
    expect(ids('We called $QLMR at $12 before it doubled.')).toContain('us-finra/past-recommendations');
    expect(ids("If you'd followed our picks this year, you'd be up 40%.")).toContain('us-finra/past-recommendations');
    expect(ids('Our last five picks returned 60% on average.', { audience: 'professional' })).not.toContain('us-finra/past-recommendations');
  });

  it('asks for fund expenses next to fund performance', () => {
    expect(ids('The Brackwell Growth Fund returned 12.4% in 2025.')).toContain('us-finra/fund-performance-costs');
    expect(
      ids('The Brackwell Growth Fund returned 12.4% in 2025. Gross expense ratio 0.62%. Total annual fund operating expenses 0.58%.'),
    ).not.toContain('us-finra/fund-performance-costs');
    expect(ids('Our money market fund returned 4.9% over the year.')).not.toContain('us-finra/fund-performance-costs');
  });

  it('asks a landing page with FINRA membership to link BrokerCheck', () => {
    expect(ids('Brackwell Securities LLC, Member FINRA/SIPC.')).toContain('us-finra/brokercheck-link');
    expect(ids("Brackwell Securities LLC, Member FINRA/SIPC. Check us on FINRA's BrokerCheck.")).not.toContain('us-finra/brokercheck-link');
    expect(ids('Brackwell Securities LLC, Member FINRA/SIPC.', { contentType: 'ad' })).not.toContain('us-finra/brokercheck-link');
  });

  it('flags copy that says FINRA checked or cleared it', () => {
    expect(ids('This offer has been vetted by FINRA.')).toContain('us-finra/finra-review-wording');
    expect(ids('FINRA has cleared our new fund.')).toContain('us-finra/finra-review-wording');
    expect(ids('Brackwell Securities LLC, Member FINRA/SIPC.')).not.toContain('us-finra/finra-review-wording');
  });
});
