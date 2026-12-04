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
// A finding can cite two rules that ask for the same thing on one line, so both ids count.
const ids = (text: string, s: Partial<CheckSettings> = {}) =>
  check(text, PACKS, { ...base, ...s }).findings.flatMap((f) => [f.ruleId, ...(f.also ?? []).map((a) => a.ruleId)]);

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

// Families from the final review on 4 December 2026, in new wording, with close lines that must stay
// clean. Firm names are invented.
describe('us final review: a denial is not a promise', () => {
  const rules = ['us-finra/promissory-claims', 'us-sec/misleading-promises'];
  for (const t of [
    'Nobody can guarantee returns, and no investment is risk-free.',
    'We cannot guarantee any return on your account.',
    "We can't promise our portfolios will never lose money.",
    'We cannot promise returns.',
    'No investment is completely safe, including our bond fund.',
  ])
    it(`leaves alone: ${t}`, () => expect(ids(t).filter((id) => rules.includes(id))).toEqual([]));
  for (const t of ['There is no safer place for your 401(k) than our bond fund.', 'Our bond fund is as safe as a CD.', 'Your nest egg stays rock-solid with Kellbrook.'])
    it(`catches safety wording: ${t}`, () => {
      expect(ids(t)).toContain('us-finra/promissory-claims');
      expect(ids(t)).toContain('us-sec/misleading-promises');
    });
});

describe('us final review: registration offered as proof of trust (Advisers Act 208(a))', () => {
  it('flags registration used to vouch for the firm', () => {
    expect(ids('Registered with the SEC, which means your money is in good hands.')).toContain('us-sec/government-approval');
    expect(ids('Kellbrook is SEC registered, so you can sleep easy.')).toContain('us-finra/regulator-endorsement');
    expect(ids('Kellbrook is FINRA regulated, so you can trust us with your investments.')).toContain('us-finra/regulator-endorsement');
  });
  it('leaves a plain registration statement alone', () => {
    const t = 'Kellbrook Advisers is an SEC-registered investment adviser. Registration does not imply a certain level of skill or training.';
    expect(ids(t)).not.toContain('us-sec/government-approval');
    expect(ids(t)).not.toContain('us-finra/regulator-endorsement');
  });
});

describe('us final review: performance boasts with no standard periods', () => {
  const rule = 'us-sec/performance-periods';
  for (const t of ['Our Core Growth portfolio is up 27% since January.', 'Clients netted 14% last year in our managed accounts.', 'The strategy delivered a 3x for early clients.'])
    it(`catches: ${t}`, () => expect(ids(t)).toContain(rule));
  it('accepts 1, 5 and 10 year figures', () =>
    expect(ids('Our Core Growth portfolio is up 27% since January. Average annual returns: 1-year 8.2%, 5-year 6.9%, 10-year 7.4%.')).not.toContain(rule));
  it('flags beating an index as a comparison', () => {
    expect(ids('Our strategy smashed the Nasdaq last year.')).toContain('us-finra/comparison-differences');
    expect(ids('Better than leaving cash in a CD.')).toContain('us-finra/comparison-differences');
  });
});

describe('us final review: forecasts in everyday words', () => {
  const rule = 'us-finra/predictions';
  for (const t of ['We think the fund will do even better next year.', 'Small caps look set to rally into 2027.', 'Our strategists expect strong returns from bonds.'])
    it(`catches: ${t}`, () => expect(ids(t)).toContain(rule));
  it('leaves a plain fact about bonds alone', () => expect(ids('Bond prices fall when interest rates rise.')).not.toContain(rule));
});

describe('us final review: star ratings, awards and easy profit', () => {
  for (const t of ['Starwell Ratings gave our fund four stars.', 'Our award-winning advisers will call you.'])
    it(`catches: ${t}`, () => {
      expect(ids(t)).toContain('us-finra/exaggerated-claims');
      expect(ids(t)).toContain('us-sec/third-party-ratings');
    });
  for (const t of ['Our investing app has five-star customer service reviews.', 'Rated four stars by Starwell Ratings as of 30 June 2026, out of 412 funds in its category.'])
    it(`leaves alone: ${t}`, () => {
      expect(ids(t)).not.toContain('us-finra/exaggerated-claims');
      expect(ids(t)).not.toContain('us-sec/third-party-ratings');
    });
  it('flags easy profit', () => {
    expect(ids('Anyone can make money with our stock picks.')).toContain('us-finra/exaggerated-claims');
    expect(ids('Investing takes time, and you can lose money.')).not.toContain('us-finra/exaggerated-claims');
  });
});
