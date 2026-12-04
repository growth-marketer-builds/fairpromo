import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'social-post',
  audience: 'retail',
  countries: ['AE'],
  excludedCountries: [],
  channels: ['public-social'],
  packs: ['uae'],
};

function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...base, ...settings }).findings.map((f) => f.ruleId);
}

const VA_WARNING =
  'Virtual assets may lose their value in full or in part and are subject to extreme volatility. You could lose all the money you invest, and you will not benefit from any form of financial protection.';
const FIRM = 'Dunemark Digital, Dubai, is regulated by VARA.';

describe('middle east: packs picked by country', () => {
  it('runs the UAE pack for the UAE and the CMA pack for Saudi Arabia', () => {
    const all = PACKS.map((p) => p.id);
    expect(packsForCountries(['AE'], all)).toContain('uae');
    expect(packsForCountries(['SA'], all)).toContain('saudi-cma');
    expect(packsForCountries(['AE'], all)).not.toContain('saudi-cma');
  });
});

describe('uae: VARA virtual asset marketing', () => {
  it('flags safety promises, urgency, a call to buy and a missing disclaimer', () => {
    const found = ids('Buy bitcoin now on Dunemark. Your crypto is safe with guaranteed returns. Offer ends tonight!');
    expect(found).toContain('uae/va-safe-guaranteed');
    expect(found).toContain('uae/va-urgency');
    expect(found).toContain('uae/va-call-to-buy');
    expect(found).toContain('uae/va-risk-disclaimer');
  });

  it('accepts balanced copy with the disclaimer and firm status', () => {
    const found = ids(`Bitcoin and ether trading on the Dunemark app. ${VA_WARNING}\n${FIRM}`);
    expect(found).toEqual([]);
  });

  it('does not accept half a disclaimer', () => {
    expect(ids(`Bitcoin trading on Dunemark. Crypto is extremely volatile.\n${FIRM}`)).toContain('uae/va-risk-disclaimer');
  });

  it('accepts the firm status line with its placeholder still in', () => {
    expect(ids('Bitcoin trading on Dunemark. [Firm name], [address], is regulated by the [DFSA, FSRA or VARA].')).not.toContain('uae/firm-status');
  });

  it('leaves ordinary wording alone', () => {
    expect(ids('Get your bitcoin wallet now on the Dunemark app.')).not.toContain('uae/va-call-to-buy');
    expect(ids('Your account tokens refresh every hour.')).not.toContain('uae/va-risk-disclaimer');
    expect(ids(`Get paid in bitcoin with Dunemark. ${VA_WARNING}\n${FIRM}`, { contentType: 'influencer-post' })).toContain('uae/va-paid-post-label');
  });

  it('asks for a paid partnership label on influencer posts', () => {
    const post = `Been using Dunemark to trade bitcoin. ${VA_WARNING}\n${FIRM}`;
    expect(ids(post, { contentType: 'influencer-post' })).toContain('uae/va-paid-post-label');
    expect(ids(`Paid partnership. #ad\n${post}`, { contentType: 'influencer-post' })).not.toContain('uae/va-paid-post-label');
  });
});

describe('uae: DFSA and FSRA financial promotions', () => {
  it('asks for the past performance warning on retail fund copy', () => {
    const text = 'The Sablewharf Income Fund returned 12% last year. Sablewharf Capital, Gate Village, DIFC, is regulated by the DFSA.';
    expect(ids(text)).toContain('uae/past-performance-warning');
    expect(ids(`${text} Past performance is not necessarily a reliable indicator of future performance.`)).not.toContain('uae/past-performance-warning');
  });

  it('asks professional-only material to say so', () => {
    const text = 'Sablewharf Credit Opportunities: a private credit strategy for institutions. Sablewharf Capital, ADGM, is regulated by the FSRA.';
    expect(ids(text, { audience: 'institutional' })).toContain('uae/professional-only');
    const fixed = `For Professional Clients only, not for retail clients. Only a person meeting the criteria for a Professional Client should act on this.\n${text}`;
    expect(ids(fixed, { audience: 'institutional' })).not.toContain('uae/professional-only');
    expect(ids(fixed, { audience: 'professional' })).not.toContain('uae/professional-only');
  });
});

describe('saudi-cma: CMA advertising rules', () => {
  const sa: Partial<CheckSettings> = { countries: ['SA'], packs: ['saudi-cma'] };

  it('flags a forecast, a guarantee and the missing warnings on a fund ad', () => {
    const found = ids('The Qarnet Growth Fund returned 14% over the past three years and will deliver 10% next year. Capital guaranteed.', sa);
    expect(found).toContain('saudi-cma/forecast');
    expect(found).toContain('saudi-cma/guaranteed');
    expect(found).toContain('saudi-cma/past-performance-warning');
    expect(found).toContain('saudi-cma/performance-source');
    expect(found).toContain('saudi-cma/value-may-fall');
    expect(found).toContain('saudi-cma/licence-statement');
  });

  it('accepts a fund ad with the licence line, source and warnings', () => {
    const text = [
      'The Qarnet Growth Fund returned 14% over the past three years.',
      'Total returns net of fees to 31 December 2025: 1 year 9.1%, 3 years 14.0%, 5 years 22.5%, since inception 30.2%.',
      'The Qarnet Saudi Equity Index, the benchmark in the Terms and Conditions, returned 8.4%, 12.9%, 20.1% and 27.7% over the same periods.',
      'You can get the Terms and Conditions and reports at qarnet.example, and the risks are set out in the Terms and Conditions.',
      'Source: Qarnet Capital fund data, January 2023 to December 2025.',
      'Past performance is not necessarily a guide to future performance.',
      'The value of investments and any income from them may fall as well as rise, and you may get back less than you invested.',
      'Qarnet Capital, Riyadh, is licensed by the Capital Market Authority.',
    ].join('\n');
    expect(ids(text, sa)).toEqual([]);
  });

  it('leaves investor relations and economic outlooks alone', () => {
    const found = ids('Contact investor relations for our annual report. The economy\'s expected growth is a topic at our event.', sa);
    expect(found).toEqual([]);
  });

  it('accepts a guarantee when a named guarantor gives it', () => {
    expect(ids('Capital is guaranteed by Hollowmere Bank at maturity.', sa)).not.toContain('saudi-cma/guaranteed');
  });
});
