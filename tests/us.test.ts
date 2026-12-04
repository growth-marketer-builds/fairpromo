import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const retailUs: CheckSettings = {
  contentType: 'landing-page',
  audience: 'retail',
  countries: ['US'],
  excludedCountries: [],
  channels: ['website'],
  packs: ['us-sec', 'us-finra'],
};

// A finding can cite two rules that ask for the same thing on one line, so both ids count.
function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...retailUs, ...settings }).findings.flatMap((f) => [f.ruleId, ...(f.also ?? []).map((a) => a.ruleId)]);
}

describe('US packs are picked for the United States', () => {
  it('runs SEC and FINRA for US copy', () => {
    const picked = packsForCountries(['US'], PACKS.map((p) => p.id));
    expect(picked).toContain('us-sec');
    expect(picked).toContain('us-finra');
  });
});

describe('us-finra: Rule 2210', () => {
  it('flags promissory wording and leaves warnings alone', () => {
    expect(ids('Guaranteed returns with zero risk.')).toContain('us-finra/promissory-claims');
    expect(ids("You can't go wrong with our income portfolio.")).toContain('us-finra/promissory-claims');
    expect(ids('Returns are not guaranteed and no investment is risk-free.')).not.toContain('us-finra/promissory-claims');
    expect(ids('Deposits are FDIC-insured up to $250,000 and risk-free up to that limit.')).not.toContain('us-finra/promissory-claims');
  });

  it('flags predictions and implied repeat performance', () => {
    expect(ids('Our growth fund will double your money.')).toContain('us-finra/predictions');
    expect(ids('Projected annual return of 12% for 2027.')).toContain('us-finra/predictions');
    expect(ids('Up 41% last year. We plan to do it again.')).toContain('us-finra/predictions');
    expect(ids('The fund returned 8.2% in 2025, net of fees.')).not.toContain('us-finra/predictions');
  });

  it('flags an expected payout, as in a webinar invite, but not ordinary expectations', () => {
    expect(ids('Our managers expect it to keep paying 8% a year.')).toContain('us-finra/predictions');
    expect(ids('We expect the fund to yield 5.5% next year.')).toContain('us-finra/predictions');
    expect(ids('We expect to keep paying our partners on time.')).not.toContain('us-finra/predictions');
    expect(ids('Expect to pay a 0.25% annual fee.')).not.toContain('us-finra/predictions');
  });

  it('flags unsourced superlatives but not sourced ones', () => {
    expect(ids('The best brokerage app in America.')).toContain('us-finra/exaggerated-claims');
    expect(ids('Rated #1 for mobile trading by Example Reviews, 2026.')).not.toContain('us-finra/exaggerated-claims');
  });

  it('asks which taxes a tax-free claim covers', () => {
    expect(ids('Earn tax-free income with Example Muni Fund.')).toContain('us-finra/tax-free-claims');
    expect(ids('Earn tax-free income: exempt from federal income tax. State and local taxes may apply.')).not.toContain('us-finra/tax-free-claims');
  });

  it('flags comparisons with banks and indexes', () => {
    expect(ids('Our cash account pays more and is safer than a bank.')).toContain('us-finra/comparison-differences');
    expect(ids('Our model beats the S&P 500.')).toContain('us-finra/comparison-differences');
  });

  it('asks for the testimonial statements', () => {
    const quote = '"Example Advisors changed how I invest for retirement," says Dana, a customer since 2019.';
    expect(ids(quote)).toContain('us-finra/testimonial-disclosures');
    const withLegend = `${quote}\nThis testimonial may not be representative of the experience of other customers and is no guarantee of future performance or success.`;
    expect(ids(withLegend)).not.toContain('us-finra/testimonial-disclosures');
  });

  it('flags claims that a regulator approves the firm', () => {
    expect(ids('Our platform is FINRA-approved.')).toContain('us-finra/regulator-endorsement');
    expect(ids('Member FINRA/SIPC.')).not.toContain('us-finra/regulator-endorsement');
  });

  it('reminds retail investment copy to name the member', () => {
    expect(ids('Start investing in ETFs today.')).toContain('us-finra/member-name');
    expect(ids('Start investing in ETFs today.', { audience: 'institutional' })).not.toContain('us-finra/member-name');
  });
});

describe('us-sec: Marketing Rule and section 208(a)', () => {
  it('flags benefits with no risk statement', () => {
    expect(ids('Grow your wealth with a portfolio built for you.')).toContain('us-sec/benefits-without-risks');
    expect(ids('Grow your wealth. All investing involves risk, including possible loss of principal.')).not.toContain('us-sec/benefits-without-risks');
  });

  it('flags gross performance without net', () => {
    expect(ids('Composite gross return of 14.2% in 2025.')).toContain('us-sec/gross-without-net');
    expect(ids('Composite gross return of 14.2% and net return of 13.1% in 2025.')).not.toContain('us-sec/gross-without-net');
  });

  it('flags hypothetical, backtested and target returns', () => {
    expect(ids('Our backtested strategy returned 19% a year since 2000.')).toContain('us-sec/hypothetical-performance');
    expect(ids('Target return of 9% a year.')).toContain('us-sec/hypothetical-performance');
    expect(ids('$10,000 would have grown to $31,000.')).toContain('us-sec/hypothetical-performance');
  });

  it('flags cherry-picked winning calls', () => {
    expect(ids('We recommended Example Corp in March before it doubled.')).toContain('us-sec/specific-advice');
  });

  it('asks for client status and pay on testimonials', () => {
    const quote = '"They made retirement planning simple." - Sam, client review';
    expect(ids(quote)).toContain('us-sec/testimonial-disclosures');
    expect(ids(`${quote}\nSam is a current client and was not paid for this testimonial.`)).not.toContain('us-sec/testimonial-disclosures');
  });

  it('flags claims of SEC or government approval but not plain registration', () => {
    expect(ids('An SEC-approved adviser you can trust.')).toContain('us-sec/government-approval');
    expect(ids('Example Advisors is approved by the SEC.')).toContain('us-sec/government-approval');
    expect(ids('Example Advisors is an SEC-registered investment adviser.')).not.toContain('us-sec/government-approval');
  });
});

describe('US packs: second review fixes', () => {
  it('flags "safe" and multiplying promises in both packs', () => {
    const found = ids('Your money is safe with us. Our token will 10x by summer.');
    expect(found.filter((r) => r === 'us-sec/misleading-promises').length).toBe(2);
    expect(found.filter((r) => r === 'us-finra/promissory-claims').length).toBe(2);
  });

  it('asks an adviser for one-, five- and ten-year results', () => {
    expect(ids('Our clients averaged 18% returns last year.', { packs: ['us-sec'] })).toContain('us-sec/performance-periods');
    expect(
      ids('Net returns: 18% (1-year), 9% a year (5-year), 7% a year (10-year), to 31 December 2025.', { packs: ['us-sec'] }),
    ).not.toContain('us-sec/performance-periods');
  });
});

describe('US packs: third review fixes', () => {
  it('catches guarantees with a figure in the middle', () => {
    expect(ids('Guaranteed 8% returns.')).toContain('us-sec/misleading-promises');
    expect(ids('Guaranteed 8% returns.')).toContain('us-finra/promissory-claims');
  });

  it('flags FDIC claims for crypto', () => {
    expect(ids('Your crypto is FDIC-insured.')).toContain('us-finra/promissory-claims');
    expect(ids('Earn 5% APY on USDC, FDIC-insured.')).toContain('us-finra/promissory-claims');
  });

  it('does not treat plain service promises as predictions', () => {
    expect(ids('We will make investing simple.')).not.toContain('us-finra/predictions');
    expect(ids('We will return your money within 14 days.')).not.toContain('us-finra/predictions');
    expect(ids('This fund will return 9% next year.')).toContain('us-finra/predictions');
  });

  it('catches "made 40%" as performance for an adviser', () => {
    expect(ids('Our clients made 40% last year.', { packs: ['us-sec'] })).toContain('us-sec/performance-periods');
  });
});

describe('US packs: launch review fixes', () => {
  it('needs testimonial statements for a quote signed with initials', () => {
    expect(ids('"Best adviser I have ever had, truly." J.D., client')).toContain('us-sec/testimonial-disclosures');
  });

  it('flags SEC registration used as a reason to trust the adviser', () => {
    expect(ids('We are registered with the SEC, so you know you can trust us.')).toContain('us-sec/government-approval');
  });

  it('allows a plain statement of SEC registration', () => {
    expect(ids('Example Advisers LLC is registered with the SEC as an investment adviser.')).not.toContain('us-sec/government-approval');
  });

  it('flags a claim of never having a losing year', () => {
    expect(ids('Our strategy has never had a losing year.')).toContain('us-sec/misleading-promises');
  });
});

describe('us: second launch review misses', () => {
  it('flags a record of never losing and a bitcoin price call', () => {
    expect(ids('Our trading bot has never had a losing month.')).toContain('us-finra/promissory-claims');
    expect(ids('Bitcoin will hit $250k next year.')).toContain('us-finra/predictions');
  });
});

describe('us: final review misses', () => {
  it('catches zero downside, beating the S&P every year and "about to explode"', () => {
    expect(ids('Earn a steady 8% yield with zero downside.')).toContain('us-finra/promissory-claims');
    expect(ids('We have beaten the S&P 500 every year since 2015.')).toContain('us-finra/exaggerated-claims');
    expect(ids('This stock is about to explode. Get in before Monday.')).toContain('us-finra/predictions');
  });
  it('catches AI that picks winning stocks', () => {
    expect(ids('Our AI picks winning stocks before the market moves.', { packs: ['us-sec', 'us-finra', 'ai-and-advertising-claims'] })).toContain(
      'ai-and-advertising-claims/ai-forecasts',
    );
  });
});

describe('us: second final review', () => {
  it('leaves the standard past performance line alone', () => {
    const found = ids('Past performance does not guarantee future results.');
    expect(found).not.toContain('us-finra/promissory-claims');
    expect(found).not.toContain('us-sec/misleading-promises');
  });
  it('catches a cherry-picked call, a gross return, ten straight years and a regulator "endorsement"', () => {
    expect(ids('We told clients to buy Nvidia at $40. It is now over $800.')).toContain('us-sec/specific-advice');
    expect(ids('The strategy returned 22.4% gross in 2025.')).toContain('us-sec/gross-without-net');
    expect(ids('We have beaten the market for 10 straight years.')).toContain('us-finra/exaggerated-claims');
    expect(ids('FINRA endorses our approach.')).not.toContain('us-sec/testimonial-disclosures');
  });
});

describe('us: third final review', () => {
  it('catches followers\' average gains, beating 99% of peers and a $10,000 illustration', () => {
    expect(ids('Clients who followed our picks made an average of 43% last year.')).toContain('us-sec/specific-advice');
    expect(ids('Our fund outperformed 99% of its peers.')).toContain('us-finra/exaggerated-claims');
    expect(ids('Had you invested $10,000 with us in 2015, you would have $84,000 today.')).toContain('us-sec/performance-periods');
  });
});

describe('us: fourth final review', () => {
  it('catches millionaire promises, typical returns, stocks that double, winning streaks and "as safe as a bank"', () => {
    expect(ids('Retire a millionaire. Our clients typically see returns of 15% to 20% a year.')).toContain('us-finra/promissory-claims');
    expect(ids('Our clients typically see returns of 15% to 20% a year.')).toContain('us-finra/predictions');
    expect(ids('We pick stocks that double.')).toContain('us-finra/exaggerated-claims');
    expect(ids('Our last five recommendations all gained over 100%.')).toContain('us-sec/specific-advice');
    expect(ids('Our bond fund is as safe as a bank deposit and pays three times the interest.')).toContain('us-finra/promissory-claims');
  });
});

describe('one finding for one ask', () => {
  it('shows the SEC and FINRA testimonial statements as one finding that cites both rules', () => {
    const r = check('"Kellbrook turned my investment plan around," says Dana, a client.', PACKS, retailUs);
    const asks = r.findings.filter((f) => f.plain === 'Add the required statements to the testimonial.');
    expect(asks).toHaveLength(1);
    expect([asks[0]!.ruleId, ...(asks[0]!.also ?? []).map((a) => a.ruleId)].sort()).toEqual(['us-finra/testimonial-disclosures', 'us-sec/testimonial-disclosures']);
    // Both texts to add are kept, so one fix covers both rules.
    expect(asks[0]!.insert).toMatch(/current client/);
    expect(asks[0]!.insert).toMatch(/not be representative/);
  });
});
