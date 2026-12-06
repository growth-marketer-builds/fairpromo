import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import type { Product } from '../src/core/types.js';

// Kinds of wording from real UK ads that the advertising regulator banned, found passing silently on 6 December
// 2026. The real ads and firm names stay private; these are fresh wordings with invented firms, of the same kinds.
// They prove these lines, not every way of saying them.

const ids = (text: string, products?: Product[]) =>
  check(text, PACKS, { contentType: 'ad', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: [], products }).findings.map(
    (f) => f.ruleId,
  );

describe('banned-ad kinds', () => {
  it('flags investing made to sound easy', () => {
    for (const t of [
      'Sign up today and make super-easy crypto trades with Quarrow.',
      'Quarrow: simple and easy to use, the way crypto should be.',
      'Invest in the top ten coins with one click on Quarrow.',
      'Buy bitcoin in 5 minutes on Quarrow.',
      'Get into crypto with Quarrow for as little as £5.',
      'Starting out with Velmora doesn’t need a finance degree.',
      'Who said trading was hard? Velmora shows you when to buy and sell.',
    ])
      expect(ids(t), t).toContain('uk-fca/trivialised-risk');
  });

  it('flags a past price rise told as a sum, and an old rise told as proof', () => {
    expect(ids('£10 in Bitcoin in 2012 would be worth over £50,000 today. Start on Quarrow.')).toContain(
      'uk-fca/past-performance-warning',
    );
    expect(ids('Silver prices have climbed over the past 20 years, and a Harlby portfolio lets you share in it.')).toContain(
      'uk-fca/past-performance-warning',
    );
  });

  it('flags gold sold as an investment with no word that it is unregulated', () => {
    expect(ids('Harlby gold coins: a tangible asset to protect your wealth. Your capital is at risk.')).toContain(
      'uk-fca/precious-metals-unregulated',
    );
    expect(
      ids(
        'Harlby gold coins: a tangible asset to protect your wealth. Physical gold is not regulated by the FCA and its value can go down as well as up.',
      ),
    ).not.toContain('uk-fca/precious-metals-unregulated');
    // A gold tier or medal is not gold sold as an investment.
    expect(ids('Upgrade to Harlby Gold membership for priority support with your investments.')).not.toContain(
      'uk-fca/precious-metals-unregulated',
    );
  });

  it('flags the push to act now and the promise of riches', () => {
    expect(ids('MISSED PEPE? GET ZORKO. Live on Quarrow now.')).toContain('uk-fca/time-pressure');
    expect(ids('Velmora trades for you. Don’t think about it. Just start.')).toContain(
      'ai-and-advertising-claims/pressure-tactics',
    );
    expect(ids('How do you become the first millionaire in your family? Velmora shows you.')).toContain('uk-fca/promised-returns');
    expect(ids('Velmora student story. Invested: £20 Income: £860')).toContain('uk-fca/promised-returns');
    expect(ids('Build digital wealth with Quarrow, the crypto app.')).toContain('uk-fca/upside-without-risk');
    expect(ids('There is no point in keeping your money in the bank when you can hold bitcoin with Quarrow.')).toContain(
      'uk-fca/comparisons-rankings',
    );
  });

  it('stays quiet on fair lines', () => {
    for (const t of [
      'Becoming a millionaire is rare. Most investors never do.',
      'Missed the webinar? Get the recording on our site.',
      'Don’t rush. Take your time to read the key information document.',
      'Opening a Velmora stocks and shares ISA takes about ten minutes. Capital at risk.',
    ])
      expect(
        ids(t).filter((x) =>
          ['uk-fca/trivialised-risk', 'uk-fca/time-pressure', 'uk-fca/promised-returns', 'ai-and-advertising-claims/pressure-tactics'].includes(x),
        ),
        t,
      ).toEqual([]);
  });

  it('reads "earn up to" as a rate paid out, not a cost of credit', () => {
    expect(ids('Earn up to 6.5% p.a on your Quarrow balance.')).not.toContain('uk-fca-credit/representative-example');
  });
});

// A second set of banned UK ads, read on 6 December 2026, showed more kinds passing silently: art, wine and whisky
// sold as investments with no word that they are unregulated, influencer posts selling easy money from a phone, and
// returns sold as exceptional. Invented firms and people again; these prove these lines, not every way of saying them.
describe('banned-ad kinds, second set', () => {
  it('flags art, wine and whisky sold as an investment with no word that it is unregulated', () => {
    for (const t of [
      'Start your art investment with Thornecliff limited edition prints.',
      'Ardlow cask whisky is the smartest investment you can make this year.',
      'Invest in Scottish cask whisky with Ardlow and join 3,000 collectors.',
      'Diversify your portfolio with Merrowby fine wine investment.',
    ])
      expect(ids(t), t).toContain('uk-fca/collectibles-unregulated');
    expect(
      ids(
        'Diversify with Merrowby fine wine investment. Wine is not regulated by the FCA, and its value can go down as well as up.',
      ),
    ).not.toContain('uk-fca/collectibles-unregulated');
    for (const t of ['Our state-of-the-art investment app is live.', 'Investment club members get a free wine tasting in May.'])
      expect(ids(t), t).not.toContain('uk-fca/collectibles-unregulated');
  });

  it('flags easy money from a phone and safety said in passing', () => {
    expect(ids('Nadia shows you a quick, easy way of making extra money from your phone. Just DM her about crypto.')).toContain(
      'uk-fca/promised-returns',
    );
    expect(ids('Learn to make money from your sofa with Quarrow crypto.')).toContain('uk-fca/promised-returns');
    expect(ids('So safe and so easy, honestly. Ask Nadia about crypto.')).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('An easy way to earn cashback on your Velmora card.')).not.toContain('uk-fca/promised-returns');
    expect(ids('Velmora is a safe and easy way to send money abroad.')).not.toContain('uk-fca/guaranteed-protected-secure');
  });

  it('flags returns sold as exceptional with a figure and no risk', () => {
    const found = ids('Short term, high yield returns. Capitalise on exceptional returns ranging from 19% + with Ardlow car leases.');
    for (const id of ['uk-fca/yield-balance', 'uk-fca/upside-without-risk', 'uk-fca/capital-at-risk']) expect(found, id).toContain(id);
  });

  it('reads "Buy Now" as a button name in how-to steps, not as pressure', () => {
    expect(ids('Pick the NFT you like on Quarrow. For a fixed price, tap Buy Now and pay from your crypto wallet.')).not.toContain(
      'uk-fca/time-pressure',
    );
    expect(ids('Bitcoin is moving fast. Buy now on Quarrow.')).toContain('uk-fca/time-pressure');
  });
});
