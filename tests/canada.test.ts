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

const MF_WARNING =
  'Commissions, trailing commissions, management fees and expenses all may be associated with mutual fund investments. Please read the prospectus before investing. Mutual funds are not guaranteed, their values change frequently and past performance may not be repeated.';
const MF_PERF_WARNING =
  'Commissions, trailing commissions, management fees and expenses all may be associated with mutual fund investments. Please read the prospectus before investing. The indicated rates of return are the historical annual compounded total returns including changes in unit value and reinvestment of all distributions and do not take into account sales, redemption, distribution or optional charges or income taxes payable by any securityholder that would have reduced returns. Mutual funds are not guaranteed, their values change frequently and past performance may not be repeated.';

describe('ca-ciro: NI 81-102 mutual fund warnings', () => {
  it('asks a fund ad for the standard warning, and accepts it', () => {
    const ad = 'The Northcairn Balanced Fund is now available through your adviser.';
    expect(ids(ad)).toContain('ca-ciro/mutual-fund-warning');
    expect(ids(`${ad}\n${MF_WARNING}`)).toEqual([]);
  });

  it('asks for the longer warning when performance is shown', () => {
    const ad = 'Northcairn Balanced Fund, Series A. 1-year 14.0%, 3-year 7.2%, 5-year 6.1%, 10-year 5.8%.';
    const found = ids(ad);
    expect(found).toContain('ca-ciro/mutual-fund-performance-warning');
    expect(found).not.toContain('ca-ciro/mutual-fund-warning');
    const shortOnly = ids(`${ad}\n${MF_WARNING}`);
    expect(shortOnly).not.toContain('ca-ciro/mutual-fund-performance-warning');
    expect(shortOnly).toContain('ca-ciro/mutual-fund-performance-wording');
    expect(ids(`${ad}\n${MF_PERF_WARNING}`)).toEqual([]);
  });

  it('leaves money market funds and "fund your account" alone', () => {
    expect(ids('The Northcairn Money Market Fund pays interest monthly.')).not.toContain('ca-ciro/mutual-fund-warning');
    expect(ids('Fund your account by e-transfer in minutes.')).toEqual([]);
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

// Deeper checks from CIRO Rule 2.7.2 and IDPC 3602 and 3640, NI 81-102 Part 15 and 81-102CP Part 13,
// CSA/IIROC Staff Notice 21-330 and CSA/CIRO Staff Notice 31-369.
function has(text: string, id: string, settings: Partial<CheckSettings> = {}): boolean {
  return ids(text, settings).includes(id);
}

describe('ca-ciro: promises, safety and forecasts in other words', () => {
  it('catches promised returns written in words and other verbs', () => {
    expect(has("You're going to make ten percent a year with the Northcairn Income Fund.", 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('The Northcairn Income Fund is guaranteed to grow.', 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('Double your money in five years with Northcairn.', 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('Some years you may earn more and some years less.', 'ca-ciro/promise-of-results')).toBe(false);
  });

  it('catches other ways of saying there is no risk, and leaves warnings alone', () => {
    expect(has('Nothing to lose with the Northcairn Income Fund.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('With Northcairn you will never lose money.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('No investment is risk-free, including this fund.', 'ca-ciro/misleading-safety')).toBe(false);
    expect(has('This fund is not without risk.', 'ca-ciro/misleading-safety')).toBe(false);
  });

  it('catches more forecast verbs and subjects, and accepts a labelled view', () => {
    expect(has('Bitcoin is set to soar.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('Bond yields are going to fall.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('We believe bond yields will fall, and here is why.', 'ca-ciro/unlabelled-forecast')).toBe(false);
    expect(has('Markets are down. We expect a rebound by spring.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('Analysts see a recovery before summer.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('Markets fell in the spring and recovered by the autumn of 2025.', 'ca-ciro/unlabelled-forecast')).toBe(false);
    expect(has('New rates will be posted on Monday.', 'ca-ciro/unlabelled-forecast')).toBe(false);
  });
});

describe('ca-ciro: unrepresentative figures, comparisons and skill claims', () => {
  it('flags figures picked to flatter', () => {
    expect(has('The Northcairn Equity Fund is up 85% since the March 2020 low.', 'ca-ciro/unrepresentative-statistics')).toBe(true);
    expect(has('Our best month returned 12%.', 'ca-ciro/unrepresentative-statistics')).toBe(true);
    expect(has('92% of our clients made money last year.', 'ca-ciro/unrepresentative-statistics')).toBe(true);
    expect(has('The fund returned 6.1% a year over 10 years.', 'ca-ciro/unrepresentative-statistics')).toBe(false);
  });

  it('flags a bare comparison with an index or a GIC, not one with the same period and source', () => {
    expect(has('The Northcairn Equity Fund beat the TSX.', 'ca-ciro/benchmark-comparison')).toBe(true);
    expect(has('Our dividend fund outperformed GICs.', 'ca-ciro/benchmark-comparison')).toBe(true);
    expect(has('The fund beat the Northcairn Canada Index over the same period: 7.2% against 6.4%.', 'ca-ciro/benchmark-comparison')).toBe(false);
    expect(has('This fund will beat the market.', 'ca-ciro/benchmark-comparison')).toBe(false);
  });

  it('flags past returns sold as a guide to the future', () => {
    expect(has('The fund will keep delivering double-digit returns.', 'ca-ciro/past-performance-future')).toBe(true);
    expect(has('Our track record is a reliable guide to the future.', 'ca-ciro/past-performance-future')).toBe(true);
    expect(has('Past performance is not a reliable indicator of future results.', 'ca-ciro/past-performance-future')).toBe(false);
  });

  it('flags exaggerated claims about the manager', () => {
    expect(has('Our managers never get it wrong.', 'ca-ciro/management-skill-claim')).toBe(true);
    expect(has('A proprietary algorithm that always wins.', 'ca-ciro/management-skill-claim')).toBe(true);
    expect(has('No manager can always beat the market.', 'ca-ciro/management-skill-claim')).toBe(false);
  });

  it('flags titles based on sales', () => {
    expect(has('Meet Dana Wrenfield, top producer and President\'s Club member.', 'ca-ciro/sales-based-title')).toBe(true);
    expect(has('Ask for Dana Wrenfield, our number one advisor by sales.', 'ca-ciro/sales-based-title')).toBe(true);
    expect(has('Dana Wrenfield, CFP, portfolio manager.', 'ca-ciro/sales-based-title')).toBe(false);
  });
});

describe('ca-ciro: NI 81-102 ratings, compound growth and set warnings', () => {
  it('asks for the rating details and accepts them', () => {
    expect(has('The Northcairn Equity Fund is a 5-star fund.', 'ca-ciro/fund-rating-ranking')).toBe(true);
    expect(has('The Northcairn Equity Fund is ranked #1 in its category.', 'ca-ciro/fund-rating-ranking')).toBe(true);
    const ok = 'The Northcairn Equity Fund is a 5-star fund. Ratings are subject to change every month.';
    expect(has(ok, 'ca-ciro/fund-rating-ranking')).toBe(false);
  });

  it('asks for the compound growth statement', () => {
    expect(has('$10,000 grows to $19,672 at 7% a year.', 'ca-ciro/compound-growth-illustration')).toBe(true);
    expect(has('Your $100,000 becomes $410,000 in twenty years.', 'ca-ciro/compound-growth-illustration')).toBe(true);
    expect(has('Annual compound returns after fees: 1 year 5.2%.', 'ca-ciro/compound-growth-illustration')).toBe(false);
    expect(has('Compound growth works in your favour over time.', 'ca-ciro/compound-growth-illustration')).toBe(true);
    const ok = 'Compound growth works in your favour. The rate of return is used only to illustrate the effects of the compound growth rate and is not intended to reflect future values of the fund.';
    expect(has(ok, 'ca-ciro/compound-growth-illustration')).toBe(false);
  });

  it('asks a money market fund for its own warning', () => {
    expect(has('The Northcairn Money Market Fund pays interest monthly.', 'ca-ciro/money-market-warning')).toBe(true);
    const ok = 'The Northcairn Money Market Fund pays interest monthly. Commissions, trailing commissions, management fees and expenses all may be associated with mutual fund investments. Please read the prospectus before investing. Mutual fund securities are not covered by the Canada Deposit Insurance Corporation or by any other government deposit insurer.';
    expect(has(ok, 'ca-ciro/money-market-warning')).toBe(false);
  });

  it('flags a fund called deposit insured, not the statement that it is not', () => {
    expect(has('Our funds are CDIC insured.', 'ca-ciro/deposit-insurance-claim')).toBe(true);
    expect(has('Choose from CDIC-protected investments.', 'ca-ciro/deposit-insurance-claim')).toBe(true);
    expect(has('Mutual fund securities are not covered by the Canada Deposit Insurance Corporation.', 'ca-ciro/deposit-insurance-claim')).toBe(false);
  });

  it('asks a protected fund to name the guarantor and the maturity date', () => {
    expect(has('The Northcairn Protected Fund is principal-protected.', 'ca-ciro/guarantee-details')).toBe(true);
    expect(has('With the Northcairn Protected Fund your capital is guaranteed.', 'ca-ciro/guarantee-details')).toBe(true);
    const ok = 'The Northcairn Protected Fund is principal-protected. The guarantee is provided by Hollowmere Assurance and applies at maturity on 30 June 2031.';
    expect(has(ok, 'ca-ciro/guarantee-details')).toBe(false);
  });

  it('asks a no-load claim for its details', () => {
    expect(has('The Northcairn Dividend Fund is a no-load fund.', 'ca-ciro/no-load-claim')).toBe(true);
    expect(has('Buy the Northcairn Dividend Fund with no sales charges.', 'ca-ciro/no-load-claim')).toBe(true);
    const ok = 'The Northcairn Dividend Fund is a no-load fund through Northcairn Direct. Management fees and operating expenses are paid by the fund.';
    expect(has(ok, 'ca-ciro/no-load-claim')).toBe(false);
  });

  it('asks a "no fees" claim to list the fees that exist', () => {
    expect(has('Buy the Northcairn Index ETF with no fees.', 'ca-ciro/fee-claim-types')).toBe(true);
    expect(has('Our Northcairn Index ETF is commission-free.', 'ca-ciro/fee-claim-types')).toBe(true);
    expect(has('Our Northcairn Index ETF is commission-free to buy. Its management fee is 0.20%.', 'ca-ciro/fee-claim-types')).toBe(false);
    expect(has('No fees to open a chequing account.', 'ca-ciro/fee-claim-types')).toBe(false);
  });

  it('flags a registered plan sold as the investment', () => {
    expect(has('Your RRSP returned 8% last year.', 'ca-ciro/registered-plan-as-investment')).toBe(true);
    expect(has('An RRSP is a smart investment.', 'ca-ciro/registered-plan-as-investment')).toBe(true);
    expect(has('Hold the Northcairn Balanced Fund in your RRSP.', 'ca-ciro/registered-plan-as-investment')).toBe(false);
  });

  it('asks for the preliminary prospectus warning', () => {
    const ad = 'The Northcairn Global Fund is coming soon. A preliminary prospectus has been filed.';
    expect(has(ad, 'ca-ciro/preliminary-prospectus-warning')).toBe(true);
    expect(has('A preliminary prospectus for the Northcairn Global Fund is on our website.', 'ca-ciro/preliminary-prospectus-warning')).toBe(true);
    const ok = `${ad} You cannot buy units of the fund until the relevant securities commissions or similar authorities issue receipts for the prospectus of the fund.`;
    expect(has(ok, 'ca-ciro/preliminary-prospectus-warning')).toBe(false);
  });
});

describe('ca-ciro: crypto platforms, 21-330', () => {
  it('flags safety tied to money services business registration', () => {
    expect(has('We are a fully licensed Money Services Business, so your crypto is safe.', 'ca-ciro/crypto-approval-claim')).toBe(true);
    expect(has('Your bitcoin is secure: we report to FINTRAC.', 'ca-ciro/crypto-approval-claim')).toBe(true);
    expect(has('Northcairn is registered with FINTRAC as a money services business.', 'ca-ciro/crypto-approval-claim')).toBe(false);
  });

  it('flags a platform calling itself an exchange', () => {
    expect(has("Northcairn, Canada's leading crypto exchange.", 'ca-ciro/crypto-exchange-claim')).toBe(true);
    expect(has('Trade bitcoin on the largest exchange in the country.', 'ca-ciro/crypto-exchange-claim')).toBe(true);
    expect(has('Northcairn is a crypto trading platform. Buy bitcoin in minutes.', 'ca-ciro/crypto-exchange-claim')).toBe(false);
  });

  it('flags bonuses, contests and deadlines tied to trading', () => {
    expect(has('The first 500 users to buy bitcoin get a bonus.', 'ca-ciro/crypto-trading-incentives')).toBe(true);
    expect(has('Trade more bitcoin, earn bigger rewards.', 'ca-ciro/crypto-trading-incentives')).toBe(true);
    expect(has('Trade $100 in bitcoin and get $20.', 'ca-ciro/crypto-trading-incentives')).toBe(true);
    expect(has('Buy bitcoin on Northcairn. Fees are shown before you confirm.', 'ca-ciro/crypto-trading-incentives')).toBe(false);
  });

  it('flags an unsupported "rated safest" claim', () => {
    expect(has('Our crypto app is rated the safest by leading agencies.', 'ca-ciro/crypto-unbalanced-claims')).toBe(true);
  });
});

describe('ca-ciro: second round, wider wording', () => {
  it('catches promises in other words, and leaves warnings about them alone', () => {
    expect(has('Stick with us and retire a millionaire.', 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('Three stocks that will make you rich in 2027.', 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('Clients can expect double digit returns going forward.', 'ca-ciro/promise-of-results')).toBe(true);
    expect(has('Beware of anyone who says you can double your money.', 'ca-ciro/promise-of-results')).toBe(false);
  });

  it('catches protection and "cannot fall" claims, and leaves denials alone', () => {
    expect(has('Your coins are fully protected, always.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('Your investment is protected by the government.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('There is no way it keeps falling.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('Prices only go up from here.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('The fund is basically a savings account that pays more.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('Crypto assets are not protected by CIPF or CDIC.', 'ca-ciro/misleading-safety')).toBe(false);
  });

  it('flags returns shown before fees, and accepts after-fee figures', () => {
    expect(has('No, returns are shown before fees.', 'ca-ciro/gross-of-fees')).toBe(true);
    expect(has('Fees are not deducted from the returns shown.', 'ca-ciro/gross-of-fees')).toBe(true);
    expect(has('The returns do not include the management fee.', 'ca-ciro/gross-of-fees')).toBe(true);
    expect(has('All returns are shown after fees.', 'ca-ciro/gross-of-fees')).toBe(false);
  });

  it('flags a free, no obligation offer that has a condition, and not a plain free event', () => {
    const offer = 'Get a free portfolio review worth $500, no obligation.\nReviews are for accounts transferring at least $25,000.';
    expect(has(offer, 'ca-ciro/free-offer-conditions')).toBe(true);
    const other = 'Complimentary plan, no strings attached.\nAvailable to clients investing a minimum of $50,000.';
    expect(has(other, 'ca-ciro/free-offer-conditions')).toBe(true);
    expect(has('Free webinar, no obligation. Attendance is free.', 'ca-ciro/free-offer-conditions')).toBe(false);
  });

  it('asks you to check an unfamiliar designation, and not a well-known one', () => {
    expect(has('Our advisors hold the Chartered Wealth Master designation.', 'ca-ciro/title-designation')).toBe(true);
    expect(has('Dana Wrenfield has the Senior Retirement Expert credential.', 'ca-ciro/title-designation')).toBe(true);
    expect(has('Dana Wrenfield holds the CFP designation.', 'ca-ciro/title-designation')).toBe(false);
  });

  it('flags a single year shown at the start of a line', () => {
    expect(has('Hollowmere Growth Fund\nReturned 18% last year.', 'ca-ciro/fund-standard-periods')).toBe(true);
    expect(has('Hollowmere Growth Fund\nGrew by twelve percent in total since launch.', 'ca-ciro/fund-standard-periods')).toBe(false);
  });

  it('flags fear of missing out and "registered so protected" on crypto', () => {
    expect(has("Don't be the only person you know who missed out on Bitcoin.", 'ca-ciro/crypto-unbalanced-claims')).toBe(true);
    expect(has('Bitcoin is the only way you will ever get ahead.', 'ca-ciro/crypto-unbalanced-claims')).toBe(true);
    expect(has('Bitcoin can fall in value. Only buy what you can afford to lose.', 'ca-ciro/crypto-unbalanced-claims')).toBe(false);
    expect(has('We are registered, so your Bitcoin is protected.', 'ca-ciro/crypto-approval-claim')).toBe(true);
    expect(has('We are registered with the OSC. Crypto assets can lose value.', 'ca-ciro/crypto-approval-claim')).toBe(false);
    expect(has('Sign up today and get $25 in Bitcoin.', 'ca-ciro/crypto-trading-incentives')).toBe(true);
    expect(has('Claim a free $25 in Bitcoin.', 'ca-ciro/crypto-trading-incentives')).toBe(true);
    expect(has('Sign up to read our Bitcoin guide.', 'ca-ciro/crypto-trading-incentives')).toBe(false);
  });

  it('leaves a segregated fund seminar alone', () => {
    expect(ids('How segregated funds work: an evening with Hollowmere Life.\nAttendance is free.\nThe fund guarantees are explained.')).not.toContain('ca-ciro/mutual-fund-warning');
  });
});

describe('ca-ciro: finfluencers, 31-369', () => {
  const post = { contentType: 'influencer-post' as const };

  it('asks a post to open with the paid or holding disclosure', () => {
    expect(has('Loving the Northcairn Balanced Fund lately.\nLink in bio.', 'ca-ciro/finfluencer-disclosure', post)).toBe(true);
    const late = 'Loving the Northcairn Balanced Fund lately.\nIt holds Canadian stocks and bonds.\nLink in bio.\nPaid promotion: Northcairn pays me a monthly fee.';
    expect(has(late, 'ca-ciro/finfluencer-disclosure', post)).toBe(true);
    const ok = 'Paid promotion: Northcairn pays me a monthly fee to talk about its Balanced Fund.\nIt holds Canadian stocks and bonds.';
    expect(has(ok, 'ca-ciro/finfluencer-disclosure', post)).toBe(false);
  });

  it('flags the general "I may have an interest" line', () => {
    expect(has('I may have a financial interest in some of the securities I mention.', 'ca-ciro/finfluencer-vague-disclosure')).toBe(true);
    expect(has('I might be paid by some of the companies I feature.', 'ca-ciro/finfluencer-vague-disclosure')).toBe(true);
    expect(has('I own 200 units of the Northcairn Balanced Fund.', 'ca-ciro/finfluencer-vague-disclosure')).toBe(false);
  });
});

// Families from the final review on 4 December 2026, in new wording, with close lines that must stay
// clean. Firm names are invented.
describe('ca-ciro final review', () => {
  it('leaves a denied guarantee or a denied lack of risk alone', () => {
    for (const t of [
      'Nobody can guarantee returns, and there is no such thing as a risk-free investment.',
      "We can't guarantee any return from the Northcairn Balanced Fund.",
      'We cannot promise returns.',
    ]) {
      expect(has(t, 'ca-ciro/promise-of-results'), t).toBe(false);
      expect(has(t, 'ca-ciro/misleading-safety'), t).toBe(false);
    }
  });

  it('asks for the standard periods on a short or one-off figure', () => {
    expect(has('The Northcairn Dividend Fund paid out 5.2% last year.', 'ca-ciro/fund-standard-periods')).toBe(true);
    expect(has('The Northcairn Fund is up 12% since February.', 'ca-ciro/fund-standard-periods')).toBe(true);
    expect(has('Northcairn Fund returns: 1-year 4.1%, 3-year 5.0%, 5-year 6.2%, 10-year 6.8%.', 'ca-ciro/fund-standard-periods')).toBe(false);
  });

  it('flags a forecast in everyday words unless it is labelled as an opinion', () => {
    expect(has('Our team reckons the fund will beat the TSX next year.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('Bitcoin should rocket once the halving hits.', 'ca-ciro/unlabelled-forecast')).toBe(true);
    expect(has('In our opinion, the fund could do well if rates fall.', 'ca-ciro/unlabelled-forecast')).toBe(false);
  });

  it('flags safety wording and comparisons with a GIC', () => {
    expect(has('As safe as a GIC, with a better yield. Northcairn Income Fund.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('A lower-risk home for your RRSP investments.', 'ca-ciro/misleading-safety')).toBe(true);
    expect(has('Unlike a GIC, this fund is not guaranteed and can lose value.', 'ca-ciro/misleading-safety')).toBe(false);
    expect(has('The Northcairn Equity Fund trounced its benchmark in 2025.', 'ca-ciro/benchmark-comparison')).toBe(true);
    expect(has('The Northcairn Income Fund is better than leaving cash in a GIC.', 'ca-ciro/benchmark-comparison')).toBe(true);
  });

  it('flags crypto urgency and easy profit', () => {
    expect(has('Spots in our bitcoin staking pool are filling up fast.', 'ca-ciro/crypto-unbalanced-claims')).toBe(true);
    expect(has('Bitcoin trading is open all week.', 'ca-ciro/crypto-unbalanced-claims')).toBe(false);
    expect(has('Even beginners can profit from our crypto app.', 'ca-ciro/promise-of-results')).toBe(true);
  });
});
