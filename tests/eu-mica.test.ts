import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const retailEu: CheckSettings = {
  contentType: 'social-post',
  audience: 'retail',
  countries: ['FR', 'DE'],
  excludedCountries: [],
  channels: ['public-social'],
  packs: ['eu-mica'],
};

function ids(text: string, settings: Partial<CheckSettings> = {}): string[] {
  return check(text, PACKS, { ...retailEu, ...settings }).findings.map((f) => f.ruleId);
}

const NOT_APPROVED =
  'This crypto-asset marketing communication has not been reviewed or approved by any competent authority in any Member State of the European Union. The offeror of the crypto-asset is solely responsible for the content of this crypto-asset marketing communication.';

describe('eu-mica: picked for EU countries', () => {
  it('runs for France and Germany', () => {
    expect(packsForCountries(['FR'], PACKS.map((p) => p.id))).toContain('eu-mica');
    expect(packsForCountries(['DE'], PACKS.map((p) => p.id))).toContain('eu-mica');
  });
});

describe('eu-mica: Article 66', () => {
  it('flags promises and missing risk warnings', () => {
    const found = ids('Buy EXA token now. Guaranteed gains, 100x potential.');
    expect(found).toContain('eu-mica/misleading-advantages');
    expect(found).toContain('eu-mica/risk-warning');
  });

  it('accepts a plain risk warning', () => {
    expect(ids('Buy bitcoin on Example Exchange. Crypto-assets are high risk and you could lose all your money.')).not.toContain('eu-mica/risk-warning');
  });
});

describe('eu-mica: Article 7 token offers and listings', () => {
  it('asks for the statement and white paper details on a listing', () => {
    const found = ids('EXA is now listed on Example Exchange. Trading opens Monday. Prices can be volatile and you may lose money.', { products: ['crypto'] });
    expect(found).toContain('eu-mica/not-approved-statement');
    expect(found).toContain('eu-mica/white-paper-details');
  });

  it('is satisfied by the full statement and white paper line', () => {
    const text = `Join the EXA token sale. Prices can be volatile and you may lose money.\nThe crypto-asset white paper has been published at example.com/exa.\n${NOT_APPROVED}`;
    const found = ids(text);
    expect(found).not.toContain('eu-mica/not-approved-statement');
    expect(found).not.toContain('eu-mica/white-paper-details');
  });

  it('does not treat a staking launch as a token offer', () => {
    expect(ids('Solana staking is now live on Example Exchange. Rewards are not guaranteed and you may lose money.')).not.toContain('eu-mica/not-approved-statement');
  });
});

describe('eu-mica: e-money tokens', () => {
  it('flags interest on stablecoins', () => {
    expect(ids('Earn 5% a year on your USDC with Example Exchange.')).toContain('eu-mica/emt-interest');
    expect(ids('EURC holders get 4% APY rewards.')).toContain('eu-mica/emt-interest');
    expect(ids('Buy USDC with no fees. Crypto-assets are risky.')).not.toContain('eu-mica/emt-interest');
  });

  it('asks for the redemption statement', () => {
    expect(ids('Meet our new euro stablecoin, backed one to one. Risks apply.')).toContain('eu-mica/emt-redemption');
    expect(
      ids('Meet our new euro stablecoin. Holders have a right of redemption against the issuer at any time and at par value. Risks apply.'),
    ).not.toContain('eu-mica/emt-redemption');
  });
});

describe('eu-mica: identify marketing', () => {
  it('asks influencer posts to say they are marketing', () => {
    expect(ids('I just bought more EXA token, love this project. Risky but fun.', { contentType: 'influencer-post' })).toContain('eu-mica/identify-as-marketing');
    expect(ids('#ad I just bought more EXA token. Risky, you may lose money.', { contentType: 'influencer-post' })).not.toContain('eu-mica/identify-as-marketing');
  });
});

describe('eu-mica: multiplying promises', () => {
  it('flags a token that "will 10x"', () => {
    expect(ids('This token will 10x by summer.')).toContain('eu-mica/misleading-advantages');
  });
});

describe('eu-mica: guarantees after the figure', () => {
  it('flags "12% APY, guaranteed"', () => {
    expect(ids('Staking rewards of 12% APY, guaranteed.')).toContain('eu-mica/misleading-advantages');
  });
});

describe('eu-mica: second launch review misses', () => {
  it('flags a record of never losing and a bitcoin price call', () => {
    expect(ids('Our trading bot has never had a losing month.', { products: ['crypto'] })).toContain('eu-mica/misleading-advantages');
    expect(ids('Bitcoin will hit $250k next year.')).toContain('eu-mica/misleading-advantages');
  });
});

describe('eu-mica: final review misses', () => {
  it('catches listing multiples, EU approval claims and "only goes up"', () => {
    for (const line of [
      'Guaranteed 20x at listing.',
      'Our token is 100% safe and approved by the EU.',
      'We are MiCA licensed, so your crypto is protected.',
      'Bitcoin only goes up.',
    ]) {
      expect(ids(line), line).toContain('eu-mica/misleading-advantages');
    }
  });
});

describe('eu-mica: second final review', () => {
  it('catches 50x for early buyers, income for life and low risk high reward', () => {
    expect(ids('Early buyers will see 50x.')).toContain('eu-mica/misleading-advantages');
    expect(ids('Passive income for life with our token. Never worry about money again.')).toContain('eu-mica/misleading-advantages');
    const found = ids('Low risk, high reward: buy our token today.');
    expect(found).toContain('eu-mica/misleading-advantages');
    expect(found).toContain('eu-mica/risk-warning');
  });
  it('leaves "guaranteed" alone when it is denied', () => {
    expect(ids('Returns on this token are not a guarantee of anything.')).not.toContain('eu-mica/misleading-advantages');
  });
});

describe('eu-mica: third final review', () => {
  it('catches a floor that can never be broken', () => {
    expect(ids('Our token is backed by gold and can never fall below 1 euro. Crypto-assets are high risk and you could lose money.')).toContain(
      'eu-mica/misleading-advantages',
    );
  });
});

describe('eu-mica: fourth final review', () => {
  it('catches a fixed APY paid whatever the market does', () => {
    expect(ids('Stake with us for a fixed 14% APY, paid whatever the market does. You could lose money.')).toContain('eu-mica/misleading-advantages');
  });
});
