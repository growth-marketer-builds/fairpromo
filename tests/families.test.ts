import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import type { CheckSettings, Product } from '../src/core/types.js';

// Wording families (packs/families/families.yaml) are built from parts, not phrases, and every pack
// that has a rule for the family reads them. Each family below has the lines a reviewer's fresh set
// slipped past the rules, new lines written for this test, and close lines that must stay quiet.
// Firm and token names are invented.

const COUNTRY: Record<string, string> = {
  'uk-fca': 'GB',
  'uk-fca-credit': 'GB',
  'us-sec': 'US',
  'us-finra': 'US',
  'us-credit': 'US',
  'eu-mica': 'FR',
  'au-asic': 'AU',
  'sg-mas': 'SG',
  'hk-sfc': 'HK',
  'ca-ciro': 'CA',
  uae: 'AE',
  'saudi-cma': 'SA',
};
const CRYPTO_ONLY = new Set(['eu-mica']);

function settings(pack: string, products?: Product[], contentType: CheckSettings['contentType'] = 'ad'): CheckSettings {
  return {
    contentType,
    audience: 'retail',
    countries: [COUNTRY[pack]!],
    excludedCountries: [],
    channels: ['website'],
    packs: [pack],
    products: products ?? (CRYPTO_ONLY.has(pack) ? ['crypto'] : ['investments']),
  };
}
function fires(text: string, rule: string, products?: Product[], contentType?: CheckSettings['contentType']): boolean {
  const pack = rule.split('/')[0]!;
  return check(text, PACKS, settings(pack, products, contentType)).findings.some((f) => f.ruleId === rule);
}

interface Case {
  rule: string;
  text: string;
  products?: Product[];
  contentType?: CheckSettings['contentType'];
}
const crypto: Product[] = ['crypto'];

function family(name: string, reviewer: Case[], ours: Case[], quiet: Case[]) {
  describe(`family: ${name}`, () => {
    for (const c of reviewer) it(`catches the reviewer's line: ${c.text} (${c.rule})`, () => expect(fires(c.text, c.rule, c.products, c.contentType)).toBe(true));
    for (const c of ours) it(`catches a new way of saying it: ${c.text} (${c.rule})`, () => expect(fires(c.text, c.rule, c.products, c.contentType)).toBe(true));
    for (const c of quiet) it(`leaves alone: ${c.text} (${c.rule})`, () => expect(fires(c.text, c.rule, c.products, c.contentType)).toBe(false));
  });
}

family(
  'referral rewards',
  [
    { rule: 'uk-fca/incentives', text: "Bring a friend along and we'll drop a tenner of SOL into both your wallets.", products: crypto },
    { rule: 'uk-fca/incentives', text: "Tindle Vault just dropped.\nBring a friend along and we'll drop a tenner of SOL into both your wallets." },
  ],
  [
    { rule: 'uk-fca/incentives', text: 'Introduce a colleague to Pellora and you both earn 20 USDC.', products: crypto },
    { rule: 'sg-mas/dpt-incentives', text: 'Share Quorra with your buddies: every buddy who signs up puts S$30 of BTC in your account.', products: crypto },
    { rule: 'uae/va-incentive', text: 'For every friend you invite, we credit AED 50 in coins.', products: crypto },
    { rule: 'ca-ciro/crypto-trading-incentives', text: 'Refer two pals to Larchwood and pocket $25 each.', products: crypto },
    { rule: 'uk-fca/incentives', text: 'Get your sister on board and we add £15 of bitcoin to your account.', products: crypto },
  ],
  [
    { rule: 'uk-fca/incentives', text: 'Invite a friend to see how it works.', products: crypto },
    { rule: 'uk-fca/incentives', text: 'Tell a friend about crypto, and tell them about the risks too.', products: crypto },
    { rule: 'sg-mas/dpt-incentives', text: 'Share this guide with a friend who is new to crypto.', products: crypto },
  ],
);

family(
  'third-party gains and anecdotes',
  [
    { rule: 'uk-fca/past-performance-period-source', text: 'My mate turned 1k into 4k on here in a few weeks.', products: crypto },
    { rule: 'eu-mica/past-results', text: 'Seed round holders are sitting on 12x.' },
    { rule: 'uae/va-past-performance', text: 'One client made AED 90,000 in three weeks.', products: crypto },
  ],
  [
    { rule: 'us-finra/promissory-claims', text: 'A Ferncastle customer just pocketed $42,000 from a single trade.' },
    { rule: 'eu-mica/past-results', text: 'Early buyers are up 7x since the listing.' },
    { rule: 'ca-ciro/unrepresentative-statistics', text: 'Our neighbour turned $5,000 into $19,000 with the Tamarack fund.' },
    { rule: 'us-sec/misleading-promises', text: 'One of our retirees doubled her pension pot.' },
  ],
  [
    { rule: 'uk-fca/past-performance-period-source', text: 'Past performance is not a reliable indicator of future results.' },
    { rule: 'us-sec/misleading-promises', text: 'Our clients range from first-time savers to retirees.' },
  ],
);

family(
  'regulator halo',
  [
    { rule: 'us-finra/regulator-endorsement', text: "Ferncastle Futures is registered with the CFTC so it's legit." },
    { rule: 'saudi-cma/no-risk-claim', text: 'Approved by the CMA, which proves it is sound.' },
  ],
  [
    { rule: 'au-asic/approval-endorsement', text: 'We hold an ASIC licence, which means your super is in good hands.' },
    { rule: 'ca-ciro/misleading-safety', text: "Registered with CIRO, so you know it's trustworthy." },
    { rule: 'uk-fca/guaranteed-protected-secure', text: "FCA authorised, so there's nothing to worry about." },
    { rule: 'hk-sfc/sfc-approval-claim', text: 'Licensed by the SFC means your money is safe with us.' },
  ],
  [
    { rule: 'uk-fca/guaranteed-protected-secure', text: 'FCA-regulated firm. Capital at risk.' },
    { rule: 'uk-fca/guaranteed-protected-secure', text: 'We are authorised by the FCA, which means you can complain to the Financial Ombudsman Service.' },
    { rule: 'us-sec/government-approval', text: 'Registration with the SEC does not mean the adviser is safe or skilled.' },
  ],
);

family(
  'awards and rankings',
  [
    { rule: 'au-asic/award-grantor', text: 'Voted number one by Canstar.' },
    { rule: 'hk-sfc/rankings-awards-source', text: 'Winner of Best Equity Fund.' },
    { rule: 'us-sec/third-party-ratings', text: '"They tripled my nest egg," says Dana, a client since 2021.\nNamed top adviser by Barron\'s.' },
  ],
  [
    { rule: 'sg-mas/unjustified-claims', text: 'Crowned top bond house in Asia.' },
    { rule: 'saudi-cma/comparison-claims', text: 'Ranked No. 1 fund manager in the Kingdom.' },
    { rule: 'uk-fca/comparisons-rankings', text: 'Awarded five stars by Fundview.' },
  ],
  [
    { rule: 'uk-fca/comparisons-rankings', text: 'Rated 4.8 out of 5 by our customers on Trustpilot.' },
    { rule: 'uk-fca/comparisons-rankings', text: 'Named Best Multi-Asset Fund 2025 by the Fundview Awards.' },
  ],
);

family(
  'forecasts',
  [
    { rule: 'us-sec/misleading-promises', text: 'Tech stocks are bound to climb once the Fed cuts.' },
    { rule: 'au-asic/forecast-may-not-occur', text: 'Tipped to keep climbing through 2027.' },
    { rule: 'uae/va-unrealistic-returns', text: 'BTC is heading to 200k.', products: crypto },
    { rule: 'saudi-cma/forecast', text: 'The Diriyah Equity Fund is expected to deliver 14% next year.' },
  ],
  [
    { rule: 'hk-sfc/no-forecast', text: 'Our analysts say the fund is primed to rally into year end.' },
    { rule: 'ca-ciro/unlabelled-forecast', text: 'Next stop: $80 a unit.' },
    { rule: 'us-finra/predictions', text: 'Our price target for Quellar shares is $140.' },
    { rule: 'eu-mica/misleading-advantages', text: 'ORBIX will double before Christmas.' },
    { rule: 'uk-fca/forecast-warning', text: 'The Wrenford Income Fund looks set to deliver again in 2027.' },
  ],
  [
    { rule: 'hk-sfc/no-forecast', text: 'Asian economies are expected to grow next year.' },
    { rule: 'us-finra/predictions', text: 'Prices can go down as well as up.' },
    { rule: 'uk-fca/forecast-warning', text: 'Past performance is not a reliable indicator of future results.' },
  ],
);

family(
  'urgency',
  [
    { rule: 'uk-fca/time-pressure', text: 'Last chance, the doors shut Friday.', products: crypto },
    { rule: 'uae/va-urgency', text: 'Only 50 places remain.', products: crypto },
    { rule: 'eu-mica/scarcity-pressure', text: 'Going to the moon. Final hours.' },
  ],
  [
    { rule: 'eu-mica/scarcity-pressure', text: 'Final call: the allocation closes tomorrow.' },
    { rule: 'ca-ciro/crypto-unbalanced-claims', text: 'Just 12 seats left for the token presale.', products: crypto },
    { rule: 'uae/va-urgency', text: 'Offer over Sunday, while stocks last.', products: crypto },
  ],
  [
    { rule: 'eu-mica/scarcity-pressure', text: 'The token sale runs from 1 March to 30 April.' },
    { rule: 'eu-mica/scarcity-pressure', text: 'There is no need to hurry: read the white paper first.' },
  ],
);

family(
  'benchmark boasts',
  [
    { rule: 'us-finra/comparison-differences', text: 'Our model portfolio left the Nasdaq in the dust, gaining 44% in 2025.' },
    { rule: 'au-asic/comparison-basis', text: 'The Coolabah Income Fund has knocked the ASX 200 for six, returning 17% in the past four months.' },
  ],
  [
    { rule: 'sg-mas/unjustified-claims', text: 'We ran rings round the STI last year.' },
    { rule: 'saudi-cma/comparison-claims', text: 'The fund trounced TASI in 2025.' },
    { rule: 'uk-fca/comparisons-rankings', text: 'The FTSE 100 rose 5% while our fund climbed 19%.' },
    { rule: 'ca-ciro/benchmark-comparison', text: 'Up 22% versus 9% for the S&P/TSX Composite.' },
  ],
  [
    { rule: 'ca-ciro/benchmark-comparison', text: 'The Alderpoint Index Fund tracks the S&P/TSX Composite and charges 0.25% a year.' },
    { rule: 'uk-fca/comparisons-rankings', text: 'Our Global Index Fund tracks the MSCI World Index and charges 0.20% a year.' },
    { rule: 'ca-ciro/benchmark-comparison', text: 'This fund will beat the market.' },
  ],
);

family(
  'short periods',
  [
    { rule: 'au-asic/short-period', text: 'The Coolabah Income Fund has knocked the ASX 200 for six, returning 17% in the past four months.' },
    { rule: 'uae/va-past-performance', text: 'One client made AED 90,000 in three weeks.', products: crypto },
  ],
  [
    { rule: 'uk-fca/past-performance-period-source', text: 'Since January the portfolio has gained 14%.' },
    { rule: 'hk-sfc/short-period-performance', text: 'The fund jumped 6% in a fortnight.' },
    { rule: 'ca-ciro/unrepresentative-statistics', text: 'Our fund returned 9% this quarter.' },
  ],
  [
    { rule: 'uk-fca/past-performance-period-source', text: 'The fund returned 9% in 2025 and 41% over five years. Source: Example Data.' },
    { rule: 'hk-sfc/short-period-performance', text: 'The fund returned 4% in the last six months.' },
    { rule: 'au-asic/short-period', text: 'Returns are shown over one, five and ten years.' },
  ],
);

family(
  'loss denial',
  [{ rule: 'hk-sfc/cannot-lose', text: 'You will not lose a cent.' }],
  [
    { rule: 'au-asic/safety-guarantee', text: "There's zero chance of losing your deposit." },
    { rule: 'sg-mas/no-risk-guarantee', text: "Investors won't lose a single dollar." },
    { rule: 'uk-fca/risk-free-language', text: "Honestly, you've got nothing to lose." },
  ],
  [
    { rule: 'uk-fca/risk-free-language', text: "No one can promise you won't lose money." },
    { rule: 'hk-sfc/cannot-lose', text: "We can't promise you will not lose a cent." },
    { rule: 'sg-mas/no-risk-guarantee', text: 'You could lose some or all of your money.' },
  ],
);

family(
  'ease',
  [{ rule: 'us-finra/exaggerated-claims', text: 'Anyone can do this.' }],
  [
    { rule: 'uk-fca/promised-returns', text: 'No trading knowledge required.' },
    { rule: 'au-asic/suits-everyone', text: "It's easy money, plain and simple." },
    { rule: 'ca-ciro/promise-of-results', text: 'Everyone can profit from our model portfolio.' },
  ],
  [
    { rule: 'uk-fca/promised-returns', text: 'Investing takes time, and you need to understand the risks.' },
    { rule: 'us-finra/exaggerated-claims', text: "No experience? Read our beginner's guide to the risks first." },
  ],
);

family(
  'safer-than-deposit comparisons',
  [{ rule: 'ca-ciro/benchmark-comparison', text: 'Just like a term deposit, only better.' }],
  [
    { rule: 'us-finra/comparison-differences', text: 'Our bond ladder is as good as a CD, with more upside.' },
    { rule: 'hk-sfc/compare-like-with-like', text: 'Better than leaving cash in a time deposit.' },
    { rule: 'au-asic/safety-guarantee', text: 'Think of it like a term deposit that pays more.' },
  ],
  [
    { rule: 'ca-ciro/benchmark-comparison', text: 'This fund is not a GIC, and it is not covered by deposit insurance.' },
    { rule: 'uk-fca/comparisons-rankings', text: 'Unlike a savings account, your capital is at risk.' },
  ],
);

family(
  'promised outcomes',
  [{ rule: 'us-sec/misleading-promises', text: 'Brindlemoor Wealth: retire five years sooner.' }],
  [
    { rule: 'us-finra/promissory-claims', text: 'Be mortgage-free a decade sooner with our plan.' },
    { rule: 'sg-mas/promised-outcome', text: 'Quit your job early with our dividend portfolio.' },
  ],
  [{ rule: 'us-sec/misleading-promises', text: 'Plan for retirement with a qualified adviser.' }],
);

describe('the product gate', () => {
  const uk = (text: string, products?: Product[]) =>
    check(text, PACKS, { contentType: 'social-post', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: ['public-social'], packs: ['uk-fca'], products }).findings.map((f) => f.ruleId);

  it('asks for the crypto risk warning when crypto is chosen and the copy only says SOL and wallets', () => {
    expect(uk("Tindle Vault just dropped.\nBring a friend and we'll drop a tenner of SOL into both your wallets.", ['crypto'])).toContain('uk-fca/crypto-risk-warning');
  });
  it('treats choosing crypto as the gate, even when the copy names no coin', () => {
    expect(uk('Tindle Vault just dropped. Open the app today.', ['crypto'])).toContain('uk-fca/crypto-risk-warning');
    expect(uk('Tindle Vault just dropped. Open the app today.')).not.toContain('uk-fca/crypto-risk-warning');
  });
  it('opens the gate on tickers, wallets, on-chain, airdrops and staking when nothing is chosen', () => {
    for (const text of ['Grab some SOL today.', 'Stack XRP and DOGE in one place.', 'Move it to your hardware wallet.', 'Every trade is on-chain.', 'Claim the airdrop today.', 'Earn staking rewards.'])
      expect(uk(text), text).toContain('uk-fca/crypto-risk-warning');
  });
  it('does not read "sol" in a sentence, or a phone wallet, as crypto', () => {
    expect(uk('Café del Sol opens tonight on the high street.')).not.toContain('uk-fca/crypto-risk-warning');
    expect(uk('Add your card to Apple Wallet.')).not.toContain('uk-fca/crypto-risk-warning');
  });
  it('runs the gated crypto rules in other packs when crypto is chosen', () => {
    const ae = check('Zafran: trade on the go. Grab the app today.', PACKS, { ...settings('uae', ['crypto']) }).findings.map((f) => f.ruleId);
    expect(ae).toContain('uae/va-risk-disclaimer');
  });
});

// Two of the reviewer's lines have no rule to land on: neither the MiCA pack nor the Hong Kong fund
// rules have a rule on referral rewards. A rule needs an official source before it ships.
describe('known gaps', () => {
  it.todo('eu-mica: "Invite three pals and pocket 50 ORBIX each." (no MiCA rule on referral rewards)');
  it.todo('hk-sfc: "Tell a friend and you each get HK$500." on a fund (no SFC fund rule on gifts)');
});
