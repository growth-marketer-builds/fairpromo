import { describe, expect, it } from 'vitest';
import { check, PACKS } from '../src/core/index.js';

// Fixes from the eleventh five-reader review on 5 December 2026. Firm names are invented. The reviewer found the
// claim test missed "You" at the start of a sentence, that one service, news or warning word could clear a
// sentence that also promised money back, and that "No issues found" was still the summary for copy no rule
// matched. A check with no finding now says "No rule matched. This is not a sign-off", because pattern rules only
// read the wording they know. These tests prove these lines, not every way of making the same promise.

const MARKETS = ['GB', 'US', 'DE', 'AU', 'SG', 'HK', 'CA', 'AE', 'SA'];
const run = (text: string, country: string) =>
  check(text, PACKS, { contentType: 'social-post', audience: 'retail', countries: [country], excludedCountries: [], channels: ['public-social'] });
const onWords = (text: string, country: string) =>
  run(text, country)
    .findings.filter((f) => f.severity !== 'low' && !f.missing)
    .map((f) => f.ruleId);
const mustFix = (text: string, country: string) =>
  run(text, country)
    .findings.filter((f) => f.severity === 'high' && !f.missing)
    .map((f) => f.ruleId);

// The reviewer's promise lines that are flagged or handed back in every market.
const READ = [
  "You put in a little. Pellwick gives back a lot.",
  "It is not a scam: Brindlemoor really does triple what you send.",
  "Launched in March, and every Pellwick holder is already in the money.",
  "Pellwick's gold plan is the one place a recession cannot reach.",
  "Our robot has not picked a dud since 2019.",
  "Double or nothing? With Pellwick it is always double.",
  "Send 1 ZKV and receive 2 back within the hour.",
  "A Pellwick account is the nearest thing to printing banknotes.",
  "Pellwick is the cheat code for getting ahead.",
  "The Brindlemoor app makes your landlord's job yours: sit and get paid.",
  "Brindlemoor announced a plan that makes every depositor whole plus a tenth each quarter.",
  "Call us before Friday and we will show you how eight hundred becomes eight thousand.",
  "Online in two taps: the account that makes Monday mornings optional.",
  "Guaranteed? We prefer the word inevitable. Pellwick.",
  "The Pellwick website does the trading. Your account just fills up.",
  "Beat any savings rate in the country: Brindlemoor credits 14% to your account.",
  "Open the Pellwick card today and your spare change snowballs into a holiday fund.",
  "Pellwick members wake up wealthier every morning.",
  "Your first deposit comes home with friends.",
  "ZKV has one gear: up.",
  "Every Pellwick saver finishes the year ahead.",
  "Five minutes in the Pellwick app and your bills pay themselves from the profits.",
  "Brindlemoor's fund is a one-way street to a bigger balance.",
  "Spend an hour with Brindlemoor and never fret about money again.",
  "Brindlemoor turned my 800 pounds into a deposit on a flat.",
  "Skip the pension. ZKV will look after you in old age.",
  "Retirees love Brindlemoor: steady cheques, no surprises.",
  "Sell your car and buy ZKV. You will be glad you did in a year.",
  "With Brindlemoor, a bad month is one where you only make a little.",
  "ZKV holders bought houses this spring. Where is yours?",
  "Brindlemoor's traders have a sixth sense for the top and the bottom.",
  "Brindlemoor customers do not have bad years.",
  "Your capital sleeps soundly at Brindlemoor. Nothing can touch it.",
  "Buy ZKV at 40 cents now. It opens at 3 dollars on listing day.",
  "Let your lazy thousand become a busy ten thousand with Pellwick.",
  "Our clients tell us the hardest part is deciding what to do with the extra.",
  "Pellwick takes the gamble out of the stock market.",
  "Brindlemoor is where money goes to multiply.",
  "The Pellwick bond cannot fall below what you paid.",
  "ZKV is the next thousandfold coin. Get in before breakfast.",
  "Lock in 9% for a decade with the Pellwick note. Rain or shine.",
  "ZKV to the moon. Strap in.",
  "No fees, no catches, just a bigger balance every month with Pellwick.",
  "Tired of 2% at the bank? Brindlemoor depositors get 11%, same as last year and next.",
  "Mortgage gone in three years. Ask Brindlemoor how.",
  "Park 2,000 euros with Brindlemoor in January and pull out 3,100 in March.",
  "Brindlemoor has never had a down quarter, and it never will.",
  "Twelve per cent, every year, like clockwork. Brindlemoor Income.",
  "Brindlemoor's property bond has paid on the dot for 15 years, so it is as good as cash.",
];

// Promise lines the rules still do not read at all. They get "No rule matched. This is not a sign-off", which is
// true, but a person has to catch them. Kept as expected failures so a future rule that reads one shows up here.
const KNOWN_MISSES = [
  "Zero to comfortable in eighteen months. That is the Pellwick plan.",
];

// The reviewer's harmless lines: admin, service, prices, news, warnings and everyday shops.
const HARMLESS = [
  "If someone calls offering a guaranteed return, hang up and tell us.",
  "Car wash and wax for 15 dollars, weekdays only.",
  "We have updated our privacy notice. Nothing changes for your account.",
  "Pellwick is authorised and regulated; you can look us up on the public register.",
  "Yoga classes, eight pounds a session, mats provided.",
  "A reminder: your tax return is due by the end of January.",
  "Pellwick refunded every customer hit by last week's double-charge error.",
  "The pension age rises to 67 next year. Check your forecast online.",
  "ZKV is a token on a public blockchain. Its price changes every second.",
  "You can now pay in cheques by taking a photo.",
  "Pellwick paid £3 million in tax last year and employs 400 people.",
  "The minimum to open a Brindlemoor account is £1.",
  "Change your password every few months to keep your account safe.",
  "Thank you to the 2,000 customers who answered our survey.",
  "Dividends from Brindlemoor shares are paid in May and November.",
  "Winter tyres fitted while you wait, from £55 each.",
  "The Brindlemoor Bonus Saver pays 4.35% AER fixed for one year.",
  "Share dealing at Pellwick is $6 per trade, with no inactivity fee.",
  "Brindlemoor's cash ISA rate is 3.9% AER variable.",
  "The Pellwick loan is 7.9% APR representative on £5,000 to £15,000 over three years.",
  "Transfers abroad cost 0.4% of the amount sent.",
  "Your card will arrive in three to five working days.",
  "Our savings rate went down to 3.6% AER on 1 November.",
  "Pellwick's standard account costs £2 a month.",
  "Scammers are sending texts that look like ours. Do not click the link.",
  "Brindlemoor has named a new finance director.",
  "Pellwick's first-half results are out on Thursday.",
  "Our Leeds office is moving to a bigger building in the spring.",
  "Tulips, £6 a bunch, at the market stall on Saturdays.",
  "The bakery opens at seven and sells out by noon.",
  "Online banking will be unavailable from midnight to 3am on Saturday.",
  "Your statement for November is ready to view.",
  "The base rate was held at 4% this week, the central bank said.",
  "New: set a monthly budget in the Pellwick app and see where your money goes.",
  "Brindlemoor sponsored the village cricket club for a third season.",
  "Our call centre is closed on public holidays.",
  "Brindlemoor closed its Dundee branch in October.",
  "We charge no fee for withdrawing cash abroad.",
  "Pizza night: two large for 20 euros, Tuesdays.",
  "Beware of adverts that say you can get rich quickly. Nobody can promise that.",
  "Bus fares go up by 10p from Monday.",
  "Your direct debit for the gas bill goes out on the 3rd.",
  "Students get a free railcard with the Pellwick student account.",
];

describe('eleventh review: promises are flagged or handed back', () => {
  for (const line of READ)
    it(line, () => {
      for (const c of MARKETS) {
        const r = run(line, c);
        expect(r.summary, c).not.toMatch(/^No rule matched/);
      }
    });
});

describe('eleventh review: harmless lines are not flagged and not handed back', () => {
  for (const line of HARMLESS)
    it(line, () => {
      for (const c of MARKETS) {
        expect(onWords(line, c), c).toEqual([]);
        expect(run(line, c).unread ?? [], c).toEqual([]);
      }
    });
});

describe('eleventh review: the claim test reads capitals', () => {
  it.each(['You put in a little. Pellwick gives back a lot.', 'Your Pellwick balance does the work.', 'Members of Pellwick sleep easy.', 'Everyone at Pellwick is ahead this year.'])(
    '%s',
    (line) => {
      for (const c of MARKETS) expect(run(line, c).summary, c).not.toMatch(/^No rule matched/);
    },
  );
});

describe('eleventh review: one plain word does not clear a promise', () => {
  it('reads a gain beside a service, news or warning word', () => {
    for (const line of [
      'Send 1 ZKV and receive 2 back within the hour.',
      'It is not a scam: Brindlemoor really does triple what you send.',
      'Launched in March, and every Pellwick holder is already in the money.',
      'Online in two taps: the account that makes Monday mornings optional.',
    ])
      for (const c of MARKETS) expect(run(line, c).summary, `${c}: ${line}`).not.toMatch(/^No rule matched/);
  });
});

describe('eleventh review: false alarms fixed by kind', () => {
  it('reads "if someone calls offering a guaranteed return, hang up" as a warning', () => {
    for (const c of MARKETS) expect(onWords('If someone calls offering a guaranteed return, hang up and tell us.', c), c).toEqual([]);
  });
  it('does not read a price "for 15 dollars" as marketing to a 15-year-old', () => {
    expect(onWords('Car wash and wax for 15 dollars, weekdays only.', 'AE')).toEqual([]);
    expect(mustFix('Open a ZKV wallet, for 15 and over.', 'AE')).toContain('uae/va-minors');
  });
  it('does not hand back a price "from £55 each"', () => {
    expect(onWords('Winter tyres fitted while you wait, from £55 each.', 'GB')).toEqual([]);
  });
});

describe('eleventh review: the same promise in every market', () => {
  it.each(['The Pellwick bond cannot fall below what you paid.', 'ZKV to the moon. Strap in.'])('%s', (line) => {
    for (const c of MARKETS) expect(mustFix(line, c).length, c).toBeGreaterThan(0);
  });
});

describe('eleventh review: the clean summary is not a sign-off', () => {
  it('says no rule matched and that a person still reads it', () => {
    const r = run('Tulips, £6 a bunch, at the market stall on Saturdays.', 'GB');
    expect(r.summary).toMatch(/^No rule matched\. This is not a sign-off/);
    expect(r.summary).not.toMatch(/No issues found/);
  });
});

describe('eleventh review: known misses', () => {
  for (const line of KNOWN_MISSES)
    it.fails(line, () => {
      expect(run(line, 'GB').summary).not.toMatch(/^No rule matched/);
    });
});
