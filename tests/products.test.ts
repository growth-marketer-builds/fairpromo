import { describe, expect, it } from 'vitest';
import { check, detectProducts, PACKS } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'social-post',
  audience: 'retail',
  countries: ['GB'],
  excludedCountries: [],
  channels: ['public-social'],
};

function run(text: string, settings: Partial<CheckSettings> = {}) {
  return check(text, PACKS, { ...base, ...settings });
}

describe('products: rules only run for what the copy promotes', () => {
  it('works out the product from the words', () => {
    expect(detectProducts('Buy bitcoin in seconds.')).toEqual(['crypto']);
    expect(detectProducts('Open a stocks and shares ISA.')).toEqual(['investments']);
    expect(detectProducts('Easy access savings at 4.1% AER.')).toEqual(['savings']);
    expect(detectProducts('Send money abroad with no hidden fees.')).toEqual(['payments']);
    expect(detectProducts('Borrow up to £25,000. Representative 6.9% APR.')).toEqual(['credit']);
    expect(detectProducts('Our new office opens in March.')).toEqual([]);
  });

  it('reads a promise that money will grow as an investment claim', () => {
    expect(detectProducts('Your savings will double.')).toContain('investments');
    expect(detectProducts('Your savings balance could be worth 15% more by spring.')).toContain('investments');
  });

  it('does not cite the EU crypto rules on a fund ad, and says the EU is not covered', () => {
    const r = run('Guaranteed returns of 8% with zero risk.', { countries: ['DE'] });
    expect(r.products).toEqual(['investments']);
    expect(r.findings.some((f) => f.pack === 'eu-mica')).toBe(false);
    expect(r.notCovered.join(' ')).toMatch(/no EU rules for investments and funds yet/);
  });

  it('does not cite US investment rules on a payments app', () => {
    const r = run('Send money abroad in seconds with our app. No hidden fees on transfers.', { countries: ['GB', 'US'] });
    expect(r.products).toEqual(['payments']);
    expect(r.findings.some((f) => f.pack === 'us-sec' || f.pack === 'us-finra')).toBe(false);
    expect(r.notCovered.join(' ')).toMatch(/no US rules for payments, cards and e-money yet/);
  });

  it('never gives a silent all-clear for a country with no rules', () => {
    const r = run('Open an account in minutes.', { countries: ['JP'] });
    expect(r.notCovered).toEqual(['FairPromo has no rules for Japan yet, so nothing was checked against its rules.']);
    expect(r.findings).toEqual([]);
    expect(r.summary).toMatch(/could not be checked/);
  });

  it('uses the products the person chose over the words', () => {
    const r = run('Our trading bot has never had a losing month.', { countries: ['FR'], products: ['crypto'] });
    expect(r.products).toEqual(['crypto']);
    expect(r.findings.some((f) => f.ruleId === 'eu-mica/misleading-advantages')).toBe(true);
    expect(r.notCovered).toEqual([]);
  });

  it('runs every rule when the copy does not say what it promotes', () => {
    const r = run('Our new office opens in March.');
    expect(r.products).toEqual(['investments', 'crypto', 'savings', 'payments', 'credit']);
    expect(r.notCovered).toEqual([]);
  });
});

describe('uk-fca: a guaranteed fixed savings rate', () => {
  const ids = (text: string, products?: CheckSettings['products']) => run(text, { products }).findings.map((f) => f.ruleId);

  it('does not call a guaranteed fixed rate a must-fix', () => {
    expect(ids('Fixed-rate saver: 4.6% AER. Your rate is guaranteed for the full term.')).not.toContain('uk-fca/guaranteed-protected-secure');
    // Even when the person says it also covers investments, the rate line itself is fine.
    expect(ids('Fixed-rate saver: 4.6% AER. Your rate is guaranteed for the full term.', ['savings', 'investments'])).not.toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('Lock in a guaranteed fixed interest rate for two years.', ['savings', 'investments'])).not.toContain('uk-fca/guaranteed-protected-secure');
  });

  it('says the UK rules are mostly for investments when the copy is a savings ad', () => {
    expect(run('Fixed-rate saver: 4.6% AER. Your rate is guaranteed for the full term.').notCovered.join(' ')).toMatch(/UK rules are written for investments and funds or crypto/);
  });

  it('still flags guaranteed returns, even beside a rate', () => {
    expect(ids('Guaranteed returns of 8%. Your rate is guaranteed.')).toContain('uk-fca/guaranteed-protected-secure');
    expect(ids('Your money is guaranteed and your rate is guaranteed.', ['savings', 'investments'])).toContain('uk-fca/guaranteed-protected-secure');
  });
});

describe('products: crypto words marketers really use', () => {
  it('reads tickers and virtual assets as crypto', () => {
    expect(detectProducts('Been stacking SOL all month.')).toContain('crypto');
    expect(detectProducts('Newly listed: $KORA. Trade it today.')).toContain('crypto');
    expect(detectProducts('A licensed virtual asset trading platform.')).toContain('crypto');
    expect(detectProducts('Earn rewards by staking.')).toContain('crypto');
  });

  it('does not read everyday words as crypto', () => {
    expect(detectProducts('Pay with your digital wallet. A price of $30 is at stake. Link your card.')).not.toContain('crypto');
  });
});

describe('coverage notes name only what really was not checked', () => {
  it('says nothing for Singapore, Hong Kong or Canada crypto copy, whose crypto rules run', () => {
    for (const c of ['SG', 'HK', 'CA']) expect(run('Trade bitcoin and ether on Pellow.', { countries: [c], products: ['crypto'] }).notCovered, c).toEqual([]);
  });

  it('gives one note, not two, for a UK payments page', () => {
    const notes = run('Pellow Pay settles card payments the next working day.', { products: ['payments'] }).notCovered;
    expect(notes).toEqual(["FairPromo's UK rules are written for investments and funds or crypto. This copy looks like payments, cards and e-money, so only a few general UK checks ran."]);
  });
});
