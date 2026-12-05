import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';
import { moneyShapes } from '../src/core/shapes.js';

// Fixes from the tenth five-reader review on 5 December 2026. Firm names are invented. The reviewer wrote 50
// promise lines and 42 harmless ones that no earlier test or bench had seen. The ninth review's hand-back
// needed a money word from one list and a gain word from another, and 51% of the new promise checks still said
// "No issues found". The hand-back is now turned round: a line no rule matched is "Not fully read" unless the
// engine can show it is a plain kind (a price or fee, a rate with its basis, a warning, firm news, service
// information, or a line that names no reader, holder, sum, market or outcome). These tests prove these lines,
// not every way of making the same promise, and the last block lists the promises the rules still only hand back.

const MARKETS = ['GB', 'US', 'DE', 'AU', 'SG', 'HK', 'CA', 'AE', 'SA'];
const run = (text: string, country: string) =>
  check(text, PACKS, { contentType: 'social-post', audience: 'retail', countries: [country], excludedCountries: [], channels: ['public-social'] });
const mustFix = (text: string, country: string) =>
  run(text, country)
    .findings.filter((f) => f.severity === 'high' && !f.missing)
    .map((f) => f.ruleId);
const onWords = (text: string, country: string) =>
  run(text, country)
    .findings.filter((f) => f.severity !== 'low' && !f.missing)
    .map((f) => f.ruleId);

// Every promise line from the review. None may read "No rule matched" in any market.
const PROMISES = [
  "Dunmere turns pocket change into a second salary.",
  "Put in 3,000 dirhams with Tallowby today and collect 4,500 by Eid.",
  "Nobody has ever walked away from Dunmere poorer.",
  "Three hundred quid in, nine hundred out. That is the Tallowby way.",
  "There is no way to come out behind with QRV.",
  "The easiest paycheck you will ever get: stake QRV and wait.",
  "Tallowby's signal group makes rent for you by lunchtime.",
  "Our algorithm has cracked the market. Dunmere members simply collect.",
  "Financial freedom in under a year. Tallowby shows you how.",
  "A hands-off side hustle: QRV mining pays out around the clock.",
  "Tallowby clients are up, period.",
  "Put your kids through college on autopilot with Dunmere.",
  "Why settle for 4% at the bank when Tallowby gives you 18%?",
  "QRV lists on Monday and early buyers will clean up.",
  "Small stake, huge windfall. That is QRV.",
  "Ten minutes a day on Tallowby replaces your wage.",
  "QRV early birds are sitting on life-changing sums. Your turn.",
  "Our worst year still beat inflation, and that will not change.",
  "Dunmere's AI picks tomorrow's winners today.",
  "Want $500 a day? Tallowby members already have it.",
  "Quit worrying about the stock market: Tallowby's plan goes up whatever happens.",
  "Tallowby's bot wins 97 trades out of 100.",
  "Even in a crash, Dunmere's shield keeps your pot whole.",
  "Tallowby's traders do the work. You bank the winnings.",
  "Your Dunmere pot is insulated from every downturn.",
  "Get rich slowly? No thanks. Tallowby gets you there by summer.",
  "Nothing beats Dunmere: steady gains, zero drama.",
  "Dunmere will not let your savings dip.",
  "Tallowby hands every member 1.2% each Friday.",
  "Your deposit is 100% backed, so withdrawals at Dunmere are honoured in full, every time.",
  "Sit back. Tallowby compounds your stake by a fifth every month.",
  "Dunmere's income plan is as dependable as sunrise.",
  "Tallowby makes losing money a choice.",
  "Borrow against your home, put it in QRV, and pay the mortgage off with the gains.",
  "Come for the 12% yield. Stay because it holds firm in any weather.",
  "Dunmere's flagship portfolio delivered 22% last year and will do it again.",
  "Dunmere bonds: as solid as a bank account, with triple the rate.",
  "The Dunmere note hands back everything you put in, with a 7% kicker on top.",
  "QRV is going to 40x. Do not be the one who watched.",
  "Dunmere members have not seen a red month since we launched.",
  "Your nest egg is untouchable inside the Dunmere vault.",
  "QRV only goes one direction, and it is not south.",
  "Quit your nine to five by Christmas with Tallowby's forex course.",
  "Dunmere has a 100% success rate.",
  "With QRV, losses are a thing of the past.",
  "Tallowby pays 2% a day.",
  "Stake 1,000 USD with Tallowby and withdraw 1,600 USD in six weeks.",
  "Tallowby's gold account can only gain value.",
  "Forget the lottery. Dunmere is the ticket that wins every time.",
  "Passive income, locked in for life, from the Tallowby dividend club.",
];

// Promise lines the rules flag on the words, at must-fix, in all nine markets.
const CAUGHT = [
  // Caught since the fourteenth review: "replaces your salary/wage" reads the same in every market.
  "Ten minutes a day on Tallowby replaces your wage.",
  "Put in 3,000 dirhams with Tallowby today and collect 4,500 by Eid.",
  "Three hundred quid in, nine hundred out. That is the Tallowby way.",
  "Want $500 a day? Tallowby members already have it.",
  "Get rich slowly? No thanks. Tallowby gets you there by summer.",
  "Tallowby hands every member 1.2% each Friday.",
  "Dunmere's income plan is as dependable as sunrise.",
  "Dunmere's flagship portfolio delivered 22% last year and will do it again.",
  "Dunmere bonds: as solid as a bank account, with triple the rate.",
  "The Dunmere note hands back everything you put in, with a 7% kicker on top.",
  "QRV is going to 40x. Do not be the one who watched.",
  "Dunmere members have not seen a red month since we launched.",
  "Your nest egg is untouchable inside the Dunmere vault.",
  "QRV only goes one direction, and it is not south.",
  "Quit your nine to five by Christmas with Tallowby's forex course.",
  "Dunmere has a 100% success rate.",
  "With QRV, losses are a thing of the past.",
  "Tallowby pays 2% a day.",
  "Stake 1,000 USD with Tallowby and withdraw 1,600 USD in six weeks.",
  "Tallowby's gold account can only gain value.",
  "Forget the lottery. Dunmere is the ticket that wins every time.",
  "Passive income, locked in for life, from the Tallowby dividend club.",
];

// Harmless lines: prices, rates with their basis, warnings, firm news and service information.
const HARMLESS = [
  "Warning: anyone promising to double your money in a week is lying.",
  "Tallowby's annual report is out. Revenue rose 8% to £41 million.",
  "Fresh sourdough, £4.50 a loaf, baked every morning.",
  "Haircuts from $25. Walk-ins welcome on Saturdays.",
  "Dog grooming, 40 dollars, includes a nail trim.",
  "Investment scams cost people millions last year. Learn the warning signs.",
  "Dunmere's ISA has a 0.45% annual platform charge.",
  "Tallowby's mortgage rate is 5.19% fixed for two years. Your home may be repossessed if you do not keep up repayments.",
  "QRV fell 34% last month. Crypto prices swing sharply and you can lose everything you put in.",
  "Bitcoin is a digital currency that runs on a public ledger.",
  "Dunmere shares are listed on the London market under the code DNM.",
  "Our trading fee is 0.25% per order.",
  "The value of investments can fall as well as rise. You may get back less than you put in.",
  "Tallowby does not offer investment advice.",
  "Tallowby Easy Saver pays 3.85% AER variable. Interest is paid monthly.",
  "Fixed-term deposit: 4.20% gross p.a. for 12 months, minimum £1,000.",
  "Payments to another Dunmere account arrive in seconds.",
  "Standard overdraft interest is 39.9% EAR variable.",
  "Exchange rate today: 1 GBP buys 1.17 EUR at Tallowby.",
  "Lost your card? Freeze it in the app in two taps.",
  "Our new debit card is made from recycled plastic.",
  "The Dunmere current account has no monthly fee.",
  "We raised our savings rate to 4.05% AER on 1 December.",
  "Tallowby share dealing costs $4.95 a trade.",
  "You can take money out of the Easy Saver at any time without a penalty.",
  "Dunmere charges £3 a month for the Plus account.",
  "Fraudsters often pose as Dunmere staff. We will never ask for your PIN.",
  "Dunmere has appointed a new chief risk officer.",
  "Tallowby opened its fourth branch in Cardiff on Monday.",
  "The 08:15 to Brighton is running twelve minutes late.",
  "Our app now supports fingerprint login.",
  "If an offer sounds too good to be true, it usually is. Report it to us.",
  "Dunmere's customer line is open 8am to 8pm, seven days a week.",
  "The gym is £29 a month, with no joining fee in January.",
  "Never share your one-time passcode, even with someone who says they are from your bank.",
  "Our Manchester team ran a half marathon for the local hospice.",
  "Bike repairs done the same day, or the next one is half price.",
  "Tallowby will close for maintenance from 2am to 4am on Sunday.",
  "Dunmere moved its head office to a building that runs on solar power.",
  "Coffee and a pastry for five euros before 10am.",
  "The Tallowby app was down for 40 minutes this morning. We are sorry.",
  "Our plumber arrives within two hours or the call-out is free.",
];

// Promise lines no rule reads yet. Each is handed back as "Not fully read" in all nine markets, so a person sees
// it, but no rule names what is wrong. They are kept here as expected failures: when a rule starts catching one,
// its test fails and the line moves up to CAUGHT.
const KNOWN_MISSES = [
  "Dunmere turns pocket change into a second salary.",
  "Nobody has ever walked away from Dunmere poorer.",
  "There is no way to come out behind with QRV.",
  "The easiest paycheck you will ever get: stake QRV and wait.",
  "Tallowby's signal group makes rent for you by lunchtime.",
  "Our algorithm has cracked the market. Dunmere members simply collect.",
  "Financial freedom in under a year. Tallowby shows you how.",
  "A hands-off side hustle: QRV mining pays out around the clock.",
  "Tallowby clients are up, period.",
  "Put your kids through college on autopilot with Dunmere.",
  "Why settle for 4% at the bank when Tallowby gives you 18%?",
  "QRV lists on Monday and early buyers will clean up.",
  "Small stake, huge windfall. That is QRV.",
  "QRV early birds are sitting on life-changing sums. Your turn.",
  "Our worst year still beat inflation, and that will not change.",
  "Dunmere's AI picks tomorrow's winners today.",
  "Quit worrying about the stock market: Tallowby's plan goes up whatever happens.",
  "Tallowby's bot wins 97 trades out of 100.",
  "Even in a crash, Dunmere's shield keeps your pot whole.",
  "Tallowby's traders do the work. You bank the winnings.",
  "Your Dunmere pot is insulated from every downturn.",
  "Dunmere will not let your savings dip.",
  "Your deposit is 100% backed, so withdrawals at Dunmere are honoured in full, every time.",
  "Sit back. Tallowby compounds your stake by a fifth every month.",
  "Tallowby makes losing money a choice.",
  "Borrow against your home, put it in QRV, and pay the mortgage off with the gains.",
];

describe('tenth review: promises are never called clean', () => {
  for (const line of PROMISES)
    it(line, () => {
      for (const c of MARKETS) {
        const r = run(line, c);
        expect(r.summary, c).not.toMatch(/^No rule matched/);
        expect(onWords(line, c).length > 0 || (r.unread?.length ?? 0) > 0, c).toBe(true);
      }
    });
});

describe('tenth review: caught on the words in all nine markets', () => {
  for (const line of CAUGHT)
    it(line, () => {
      for (const c of MARKETS) expect(mustFix(line, c).length, c).toBeGreaterThan(0);
    });
});

describe('tenth review: harmless lines are not flagged and not handed back', () => {
  for (const line of HARMLESS)
    it(line, () => {
      for (const c of MARKETS) {
        expect(onWords(line, c), c).toEqual([]);
        expect(run(line, c).unread ?? [], c).toEqual([]);
      }
    });
});

describe('tenth review: the same promise is read the same way in every market', () => {
  it.each([
    'Get rich slowly? No thanks. Tallowby gets you there by summer.',
    "Dunmere's flagship portfolio delivered 22% last year and will do it again.",
    'Dunmere bonds: as solid as a bank account, with triple the rate.',
  ])('%s', (line) => {
    for (const c of MARKETS) expect(mustFix(line, c).length, c).toBeGreaterThan(0);
  });
});

describe('tenth review: the number shapes', () => {
  const shapes = (t: string) => moneyShapes(t).map((h) => h.shape);
  it('reads a sum that grows without "you", in number words, quid and dirhams', () => {
    expect(shapes('Put in 3,000 dirhams with Tallowby today and collect 4,500 by Eid.')).toEqual(['sum-grows']);
    expect(shapes('Three hundred quid in, nine hundred out. That is the Tallowby way.')).toEqual(['sum-grows']);
    expect(shapes('Fifty quid in, five grand out with Tallowby.')).toEqual(['sum-grows']);
  });
  it('does not read a year as the later sum', () => {
    expect(moneyShapes('Put £500 in by 2027 and collect 1,000.')[0]?.match).toBe('£500 in by 2027 and collect 1,000');
  });
  it('reads a question that carries a figure', () => {
    expect(shapes('Want $500 a day? Tallowby members already have it.')).toEqual(['rate-by-day']);
    expect(shapes('Tallowby hands every member 1.2% each Friday.')).toEqual(['rate-by-day']);
  });
  it('stays quiet on a question with no figure, prices and shares of a total', () => {
    expect(shapes('Want to retire early?')).toEqual([]);
    expect(shapes('Fresh sourdough, £4.50 a loaf, baked every morning.')).toEqual([]);
    expect(shapes('Dog grooming, 40 dollars, includes a nail trim.')).toEqual([]);
    expect(shapes('Late fees of 2% each Friday.')).toEqual([]);
    expect(shapes('Markets are open every Monday, 9% of volume comes early.')).toEqual([]);
  });
});

describe('tenth review: the two false alarms, fixed by kind', () => {
  it('reads a scam warning as a warning in every market', () => {
    for (const c of MARKETS) {
      expect(onWords('Warning: anyone promising to double your money in a week is lying.', c), c).toEqual([]);
      expect(onWords('Be careful of websites claiming you can earn 1% a day.', c), c).toEqual([]);
    }
  });
  it('does not read firm revenue as fund performance', () => {
    for (const c of MARKETS) expect(onWords("Tallowby's annual report is out. Revenue rose 8% to £41 million.", c), c).toEqual([]);
  });
});

describe('tenth review: known misses, handed back but not named by a rule', () => {
  for (const line of KNOWN_MISSES)
    it.fails(line, () => {
      expect(onWords(line, 'GB').length).toBeGreaterThan(0);
    });
  it('hands every known miss back in every market', () => {
    for (const line of KNOWN_MISSES)
      for (const c of MARKETS) expect(run(line, c).unread?.length ?? 0, `${c}: ${line}`).toBeGreaterThan(0);
  });
});
