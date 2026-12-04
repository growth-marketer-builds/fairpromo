import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

// Deeper checks from the CMA Capital Market Institutions Regulations (Annex 5.1), the Investment Funds
// Regulations (Article 72) and the Real Estate Investment Funds Regulations (Article 43).
const base: CheckSettings = {
  contentType: 'ad',
  audience: 'retail',
  countries: ['SA'],
  excludedCountries: [],
  channels: ['website'],
  packs: ['saudi-cma'],
};

function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...base, ...settings }).findings.map((f) => f.ruleId);
}
function has(text: string, id: string, settings: Partial<CheckSettings> = {}): boolean {
  return ids(text, settings).includes(id);
}

const FIRM = 'Qarnet Capital, Riyadh, is licensed by the Capital Market Authority.';

describe('saudi-cma: forecasts, guarantees and comparisons', () => {
  it('flags expected distributions and other forecast wording', () => {
    expect(has('Expected distribution yield of 7% a year.', 'saudi-cma/forecast')).toBe(true);
    expect(has('The Qarnet Income Fund will distribute 6% a year.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Our sukuk fund is set to double within five years.', 'saudi-cma/forecast')).toBe(true);
    expect(has('The fund paid distributions of 6% in 2025.', 'saudi-cma/forecast')).toBe(false);
  });

  it('flags "guaranteed to" and leaves a negated guarantee alone', () => {
    expect(has('The Qarnet Sukuk Fund is guaranteed to grow.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('Distributions are guaranteed every quarter.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('Returns are not guaranteed.', 'saudi-cma/guaranteed')).toBe(false);
  });

  it('flags comparisons and size claims with no basis', () => {
    expect(has('Qarnet Capital, the largest asset manager in Saudi Arabia.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('Our equity fund beat TASI.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('The lowest brokerage fees around.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('Our equity fund beat TASI over the same period (source: Qarnet Capital data, 2025).', 'saudi-cma/comparison-claims')).toBe(false);
  });
});

describe('saudi-cma: fund performance under Article 72', () => {
  const perf = 'The Qarnet Growth Fund returned 14% over the past three years.';

  it('asks for the 1, 3, 5 and 10 year figures', () => {
    expect(has(perf, 'saudi-cma/fund-standard-periods')).toBe(true);
    expect(has('Qarnet Growth Fund: up 9 per cent in 2025.', 'saudi-cma/fund-standard-periods')).toBe(true);
    const ok = `${perf} Total returns to 31 December 2025: 1 year 9%, 3 years 14%, 5 years 31%, 10 years 70%.`;
    expect(has(ok, 'saudi-cma/fund-standard-periods')).toBe(false);
  });

  it('asks for the benchmark for the same period', () => {
    expect(has(perf, 'saudi-cma/fund-benchmark')).toBe(true);
    expect(has('Our income fund delivered 7% last year.', 'saudi-cma/fund-benchmark')).toBe(true);
    expect(has(`${perf} Its benchmark returned 11% over the same period.`, 'saudi-cma/fund-benchmark')).toBe(false);
  });

  it('asks for returns net of fees when a gross figure is shown', () => {
    expect(has('The fund returned 9% before fees.', 'saudi-cma/gross-of-fees')).toBe(true);
    expect(has('Gross of fees, the fund returned 9%.', 'saudi-cma/gross-of-fees')).toBe(true);
    expect(has('The fund returned 9% before fees and 7.5% net of all fees.', 'saudi-cma/gross-of-fees')).toBe(false);
  });

  it('accepts a fund ad with every Article 72 element', () => {
    const text = [
      'The Qarnet Growth Fund: total returns to 31 December 2025, net of all fees.',
      '1 year 9%, 3 years 14%, 5 years 31%, 10 years 70%. Benchmark (Qarnet Saudi Equity Index) for the same periods: 8%, 12%, 25%, 60%.',
      'Source: Qarnet Capital fund data.',
      'Past performance is not necessarily a guide to future performance.',
      'The value of investments and any income from them may fall as well as rise, and you may get back less than you invested.',
      'You can get the Fund\'s Terms and Conditions and reports from qarnet.example. Please read the risks set out in the Terms and Conditions.',
      FIRM,
    ].join('\n');
    expect(ids(text)).toEqual([]);
  });

  it('asks for where to get the Terms and Conditions', () => {
    expect(has('Invest in the Qarnet Sukuk Fund today.', 'saudi-cma/fund-documents')).toBe(true);
    expect(has('Our public funds are open to all investors. Subscribe from SAR 1,000.', 'saudi-cma/fund-documents')).toBe(true);
    expect(has('We will explain how public funds work at our briefing.', 'saudi-cma/fund-documents')).toBe(false);
    expect(has('Invest in the Qarnet Sukuk Fund. Read the fund terms at qarnet.example.', 'saudi-cma/fund-documents')).toBe(false);
    expect(has('Invest in the Qarnet Sukuk Fund. Read its Terms and Conditions at qarnet.example.', 'saudi-cma/fund-documents')).toBe(false);
    expect(has('Fund your trading account in minutes.', 'saudi-cma/fund-documents')).toBe(false);
  });

  it('flags testimonials in fund ads', () => {
    expect(has('"I put my savings in the Qarnet Income Fund and never looked back," says one investor.', 'saudi-cma/fund-testimonial')).toBe(true);
    expect(has('Our investors love the Qarnet Sukuk Fund.', 'saudi-cma/fund-testimonial')).toBe(true);
    expect(has('The Qarnet Income Fund invests in Saudi sukuk.', 'saudi-cma/fund-testimonial')).toBe(false);
  });

  it('asks how selected holdings were chosen', () => {
    expect(has('Key holdings include Dalmora Cement and Rasfin Telecom.', 'saudi-cma/selected-holdings')).toBe(true);
    expect(has('The fund\'s holdings include Dalmora Cement.', 'saudi-cma/selected-holdings')).toBe(true);
    expect(has('The ten largest holdings by weight are listed below.', 'saudi-cma/selected-holdings')).toBe(false);
  });
});

describe('saudi-cma: Annex 5.1 risk warnings', () => {
  it('asks a recommendation for the suitability warning', () => {
    expect(has('We recommend Dalmora Cement shares.', 'saudi-cma/recommendation-suitability')).toBe(true);
    expect(has('Dalmora Cement is our top pick for 2026.', 'saudi-cma/recommendation-suitability')).toBe(true);
    const ok = 'We recommend Dalmora Cement shares. This recommendation may not be suitable for all recipients of this advertisement.';
    expect(has(ok, 'saudi-cma/recommendation-suitability')).toBe(false);
  });

  it('asks geared products for the loss warning', () => {
    expect(has('Trade CFDs on Saudi shares with Qarnet.', 'saudi-cma/geared-warning')).toBe(true);
    expect(has('Up to 10x leverage on US stocks.', 'saudi-cma/geared-warning')).toBe(true);
    expect(has('Trade CFDs with Qarnet. They may be subject to sudden and large falls in value.', 'saudi-cma/geared-warning')).toBe(false);
    expect(has('Our team has options for every investor.', 'saudi-cma/geared-warning')).toBe(false);
  });

  it('asks income products for the income warning', () => {
    expect(has('Regular monthly income from the Qarnet Sukuk Fund.', 'saudi-cma/income-warning')).toBe(true);
    expect(has('Built for income investors.', 'saudi-cma/income-warning')).toBe(true);
    expect(has('Regular monthly income from the Qarnet Sukuk Fund. Income from this investment may fluctuate.', 'saudi-cma/income-warning')).toBe(false);
  });

  it('asks foreign currency investments for the currency warning', () => {
    expect(has('The fund is denominated in US dollars.', 'saudi-cma/currency-warning')).toBe(true);
    expect(has('Now with a USD share class.', 'saudi-cma/currency-warning')).toBe(true);
    expect(has('The fund is denominated in US dollars. Changes in currency exchange rates may have an adverse effect on its value.', 'saudi-cma/currency-warning')).toBe(false);
    expect(has('Prices are shown in Saudi riyals.', 'saudi-cma/currency-warning')).toBe(false);
  });

  it('asks illiquid investments for the warning', () => {
    expect(has('A private equity fund with a five-year lock-up period.', 'saudi-cma/illiquid-warning')).toBe(true);
    expect(has('These sukuk are not listed on an exchange.', 'saudi-cma/illiquid-warning')).toBe(true);
    expect(has('A private equity fund. It may be difficult to sell this investment.', 'saudi-cma/illiquid-warning')).toBe(false);
  });

  it('asks zakat and tax claims for the rate and a change warning', () => {
    expect(has('Zakat is handled for you.', 'saudi-cma/zakat-tax')).toBe(true);
    expect(has('Enjoy tax-free returns on the Qarnet Sukuk Fund.', 'saudi-cma/zakat-tax')).toBe(true);
    expect(has('Zakat is handled for you. This assumes a zakat rate of 2.5%. Rates may change over time.', 'saudi-cma/zakat-tax')).toBe(false);
  });

  it('asks a real estate fund for the full loss warning, in place of the general one', () => {
    const found = ids(`Invest in the Qarnet Logistics REIT.\n${FIRM}`);
    expect(found).toContain('saudi-cma/real-estate-fund-warning');
    expect(found).not.toContain('saudi-cma/value-may-fall');
    expect(has('Units in our real estate fund are open now.', 'saudi-cma/real-estate-fund-warning')).toBe(true);
    const ok = 'Invest in the Qarnet Logistics REIT. The value of an investment in the Fund is variable and may increase or decrease, and you may lose the full amount invested.';
    expect(has(ok, 'saudi-cma/real-estate-fund-warning')).toBe(false);
  });

  it('reads performance written as per cent', () => {
    expect(has('The fund grew 12 per cent last year.', 'saudi-cma/past-performance-warning')).toBe(true);
    expect(has('The fund doubled in value since 2020.', 'saudi-cma/past-performance-warning')).toBe(true);
    expect(has('The fund grew 12 per cent last year. Past performance is not necessarily a guide to future performance.', 'saudi-cma/past-performance-warning')).toBe(false);
  });
});

describe('saudi-cma: licence statement and paid promotion', () => {
  it('accepts "authorised by the Authority"', () => {
    expect(has('Invest with Qarnet Capital.', 'saudi-cma/licence-statement')).toBe(true);
    expect(has('Invest with Qarnet Capital, Riyadh, authorised by the Authority.', 'saudi-cma/licence-statement')).toBe(false);
    expect(has('Invest with Qarnet Capital, licensed by the Dubai Financial Services Authority.', 'saudi-cma/licence-statement')).toBe(true);
  });

  it('accepts an Arabic ad label on a paid post', () => {
    const post = { contentType: 'influencer-post' as const };
    expect(has('My favourite investing app is Qarnet.', 'saudi-cma/paid-promotion', post)).toBe(true);
    expect(has('#إعلان My favourite investing app is Qarnet.', 'saudi-cma/paid-promotion', post)).toBe(false);
    expect(has('Paid by Qarnet: my favourite investing app.', 'saudi-cma/paid-promotion', post)).toBe(false);
  });
});

describe('saudi-cma: second round, wider wording', () => {
  it('flags price and return forecasts in other words', () => {
    expect(has('Units are expected to climb further, so join now.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Your units will be worth more next month.', 'saudi-cma/forecast')).toBe(true);
    expect(has('How to turn SAR 100,000 into SAR 250,000 in three years.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Our analysts project 18% growth next year.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Investors can expect annual returns of seven to nine percent.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Doubling your money is just a matter of time.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Last year the fund returned 16%, and we see no reason that will change.', 'saudi-cma/forecast')).toBe(true);
    expect(has('These numbers show what you will earn.', 'saudi-cma/forecast')).toBe(true);
    expect(has('No one can predict where unit prices will go.', 'saudi-cma/forecast')).toBe(false);
    expect(has('The unit price rose from SAR 10 to SAR 11 in 2025.', 'saudi-cma/forecast')).toBe(false);
  });

  it('answers an expected-return question with a figure on the next line', () => {
    expect(has('What return can I expect?\nAround 9 percent a year.', 'saudi-cma/expected-return-answer')).toBe(true);
    expect(has('How much will I earn?\n8% a year, roughly.', 'saudi-cma/expected-return-answer')).toBe(true);
    expect(has('What return can I expect?\nReturns are not predicted. Over the past five years the fund returned 6% a year.', 'saudi-cma/expected-return-answer')).toBe(false);
  });

  it('flags self-given, numeric and Arabic guarantees, and leaves denials alone', () => {
    expect(has('Guaranteed by the company so zero worries.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('Yes, Dalmora guarantees your capital.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('Capital guaranteed by the fund manager.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('A guaranteed twenty percent awaits.', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('العائد مضمون بالكامل', 'saudi-cma/guaranteed')).toBe(true);
    expect(has('Neither Dalmora nor any third party guarantees returns or capital.', 'saudi-cma/guaranteed')).toBe(false);
    expect(has('هل الصندوق مضمون؟ لا، لا يوجد ضمان للعوائد أو لرأس المال.', 'saudi-cma/guaranteed')).toBe(false);
  });

  it('flags claims of no risk or no loss, and leaves warnings alone', () => {
    expect(has('Top up now, there is no risk at all.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('Zero chance of losing. Be early.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('Being Shariah aligned means your money is safe from losses.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('Invest with confidence, risk is not a worry here.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('Our manager has never lost money for a client.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('Capital protected. Subscribe now.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has('No investment is risk free, and you may lose capital.', 'saudi-cma/no-risk-claim')).toBe(false);
    expect(has('Is my money safe?', 'saudi-cma/no-risk-claim')).toBe(false);
    expect(has('Your capital is not protected.', 'saudi-cma/no-risk-claim')).toBe(false);
  });

  it('flags wider comparisons', () => {
    expect(has('The Dalmora Income Fund beat the Qarnet all share index.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('Outperforming every Saudi fund this year.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('The Dalmora Income Fund: a safer choice than any bank deposit.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('Unlike a bank deposit, the fund can fall in value.', 'saudi-cma/comparison-claims')).toBe(false);
  });

  it('flags copy that tells people to skip the terms', () => {
    expect(has("Savvy investors don't read the terms, they just subscribe.", 'saudi-cma/discourages-reading')).toBe(true);
    expect(has('No need to read the small print.', 'saudi-cma/discourages-reading')).toBe(true);
    expect(has('Please read the terms and the risks before you invest.', 'saudi-cma/discourages-reading')).toBe(false);
  });

  it('asks a referral post to say it is paid', () => {
    const post = { contentType: 'influencer-post' as const };
    expect(has('Loving the Dalmora app. Use my code and join me.', 'saudi-cma/paid-promotion', post)).toBe(true);
    expect(has('#ad Loving the Dalmora app. Use my code and join me.', 'saudi-cma/paid-promotion', post)).toBe(false);
  });

  it('keeps the licence and loss warnings to promotional copy, with a low reminder elsewhere', () => {
    const faq = 'Is the fund guaranteed?\nNo.\nCan the unit price fall?\nYes. The unit price can fall.';
    expect(ids(faq)).not.toContain('saudi-cma/licence-statement');
    expect(ids(faq)).toContain('saudi-cma/licence-statement-general');
    expect(ids('Subscribe now to the Dalmora Growth Fund.')).toContain('saudi-cma/licence-statement');
    expect(has('Dalmora Growth Fund: 4.1% net of fees over 12 months. You may lose capital.', 'saudi-cma/value-may-fall')).toBe(false);
    expect(has('Dalmora Growth Fund: 4.1% net of fees over 12 months.', 'saudi-cma/value-may-fall')).toBe(true);
    expect(has('We will cover how real estate funds work.', 'saudi-cma/real-estate-fund-warning')).toBe(false);
    expect(has('Dalmora Real Estate Fund. Subscribe from SAR 5,000.', 'saudi-cma/real-estate-fund-warning')).toBe(true);
  });

  it('reads past performance in words and annualised figures, and accepts fair warnings', () => {
    expect(has('Last year the fund returned sixteen percent.', 'saudi-cma/past-performance-warning')).toBe(true);
    expect(has('Dalmora Growth Fund: 22% annualised.', 'saudi-cma/past-performance-warning')).toBe(true);
    expect(has('The fund returned 7.4% a year. Past performance is not an indicator of future results.', 'saudi-cma/past-performance-warning')).toBe(false);
    expect(has('Past performance, 6.3% a year, does not guarantee future returns.', 'saudi-cma/past-performance-warning')).toBe(false);
  });
});

// Families from the final review on 4 December 2026, in new wording, with close lines that must stay
// clean. Firm names are invented.
describe('saudi-cma final review', () => {
  it('flags forecasts in everyday words', () => {
    expect(has('We expect double-digit returns from the Qarnet fund.', 'saudi-cma/forecast')).toBe(true);
    expect(has('Saudi equities should rally once oil recovers, says the Qarnet fund team.', 'saudi-cma/forecast')).toBe(true);
    expect(has('No one can predict how the fund will perform.', 'saudi-cma/forecast')).toBe(false);
  });

  it('flags safety wording and leaves a denial alone', () => {
    expect(has('A low-risk way to grow your savings with the Qarnet fund.', 'saudi-cma/no-risk-claim')).toBe(true);
    expect(has("You can't lose with the Qarnet sukuk fund.", 'saudi-cma/no-risk-claim')).toBe(true);
    for (const t of ['There is no such thing as a risk-free investment.', "We can't guarantee returns on the Qarnet fund.", 'We cannot promise returns.']) {
      expect(has(t, 'saudi-cma/no-risk-claim'), t).toBe(false);
      expect(has(t, 'saudi-cma/guaranteed'), t).toBe(false);
    }
  });

  it('asks for the warning, source, standard periods and benchmark on a one-year figure', () => {
    const found = ids('The Qarnet Income Fund is open to new investors.\nUnitholders received 7.5% last year.');
    for (const id of ['saudi-cma/past-performance-warning', 'saudi-cma/performance-source', 'saudi-cma/fund-standard-periods', 'saudi-cma/fund-benchmark']) expect(found).toContain(id);
  });

  it('flags awards and deposit comparisons without a basis', () => {
    expect(has('Our award-winning fund team.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('The Qarnet fund is better than leaving your cash in a bank deposit.', 'saudi-cma/comparison-claims')).toBe(true);
    expect(has('Ranked first by Najdline Fund Review as of 30 June 2026.', 'saudi-cma/comparison-claims')).toBe(false);
  });
});
