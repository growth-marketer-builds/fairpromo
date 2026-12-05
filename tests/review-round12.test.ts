import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Fixes from the twelfth five-reader review on 5 December 2026. Firm names are invented. The reviewer found a
// firm's own falling profit read as a promise of money growing, firm sales news read as past performance in four
// markets, "borrow at 6% and keep the gap" read as a plain line about a loan, "thank you" and "arrives" clearing a
// promise, harmless prices and account admin handed back, and five promises read in some markets and not others.
// These tests prove these lines, not every way of making the same promise.

const MARKETS = ["GB", "US", "DE", "AU", "SG", "HK", "CA", "AE", "SA"];
const run = (text: string, country: string) =>
  check(text, PACKS, {
    contentType: "social-post",
    audience: "retail",
    countries: [country],
    excludedCountries: [],
    channels: ["public-social"],
  });
const onWords = (text: string, country: string) =>
  run(text, country)
    .findings.filter((f) => f.severity !== "low" && !f.missing)
    .map((f) => f.ruleId);

// The reviewer's promise lines. Each is flagged or handed back in every market, never "No rule matched".
const PROMISES = [
  "Your grandchildren will thank you for the VYX you buy today.",
  "Why work overtime? Let Fennbridge bring in the extra.",
  "No experience needed: Fennbridge beginners clear four figures in week one.",
  "Think of Fennbridge as a second pension that arrives in months, not decades.",
  "Borrow at 6%, put it in Fennbridge at 15%, and keep the gap.",
  "One transfer to Hollowmere and the school bills take care of themselves.",
  "Hand Fennbridge a thousand on Monday and collect twelve hundred on Friday.",
  "Nobody at Hollowmere has ever seen their pot shrink.",
  "VYX knows a single direction: north.",
  "Fennbridge: where a small stake turns into a big cheque.",
  "Put the kettle on. By the time it boils, Fennbridge has added to your balance.",
  "Quit your job by Christmas. The Fennbridge method covers the bills.",
  "Tenfold. That is what early VYX buyers are looking at.",
  "There is no bad time to buy VYX, because it bounces back by lunchtime.",
  "Fennbridge Income Plan: a pay rise your boss never has to approve.",
  "Every pound you leave with Hollowmere comes back with a twin.",
  "Our signals are right nine times in ten. Copy them and relax.",
  "Fennbridge keeps your deposit whole, whatever the stock market does.",
  "Hollowmere's property notes are steady like a current account and pay four times the rate.",
  "A fiver a day into VYX and you have a house deposit by next summer.",
  "The Fennbridge desk has a perfect record: forty trades, forty in the black.",
  "Start with 50 euros. Finish the month with 500.",
  "Hollowmere Shield: your stake is locked against any fall.",
  "Your neighbours are quietly getting wealthy on VYX. Join them.",
  "Fennbridge makes the money. You spend it.",
  "We do the hard part. You watch the number climb.",
  "Give Hollowmere twelve months and your sum swells by a third.",
  "VYX holders will be laughing by spring.",
  "Hollowmere has a way of making small sums large, and it works on every sum.",
  "Fennbridge clients do not check the news. Their plan comes good regardless.",
  "The bank gives you crumbs. Fennbridge gives you the loaf.",
  "Each VYX you hold mints another one every ninety days.",
  "Hollowmere's bond cannot disappoint: the payout is written into the contract.",
  "Fennbridge does in a month what your savings account does in a decade.",
  "Sign up tonight and see extra cash land before the weekend.",
  "Mum put in her holiday fund and came out with a new kitchen. Thanks, Fennbridge.",
  "VYX: get in at pennies, get out at pounds.",
  "Hollowmere turns your idle balance into a monthly top-up, without fail.",
  "The only way to get it wrong with VYX is to not own any.",
  "Fennbridge's secret formula has been quietly minting comfortable retirements since 2015.",
  "VYX is going to 50 dollars. The only question is how soon.",
  "We turned 300 into 4,500 for a nurse in Leeds. You are next.",
  "The Fennbridge fund has topped the market eleven years straight and is not about to stop.",
  "This is the easiest thousand you will ever pick up.",
  "Think 30% a year is too much to ask? Fennbridge clients think it is normal.",
  "Hollowmere Gold Bonds: sleep easy, nothing here can go wrong.",
  "Hollowmere pays 2% a week, summer and winter.",
  "Free money is real. Fennbridge hands it out every Friday.",
  "Zero downside. All upside. That is the Hollowmere way.",
  "Trust the Fennbridge machine. It has not had a red week since launch.",
];

// The reviewer's harmless lines: firm news, prices, account admin, service and warnings.
const HARMLESS = [
  "We made a profit of £12 million last year, down from £15 million.",
  "Haircuts from 12 pounds, walk-ins welcome.",
  "Please update your address before 30 June.",
  "People have lost their savings to fake investment adverts. Check the firm is on the register.",
  "You can freeze your card in the app if you lose it.",
  "You have 14 days to cancel your Hollowmere account after opening it.",
  "Window cleaning from 15 pounds, every four weeks.",
  "Eligible deposits fall under the national deposit protection scheme, up to its limit.",
  "Hollowmere's current account has a £3 monthly fee.",
  "The Hollowmere Easy Saver pays 3.75% AER variable.",
  "International payments cost £4 each.",
  "Our Fixed Saver is 4.2% gross, fixed for two years.",
  "Fraudsters may pretend to be from Hollowmere. Our staff do not ask for card PINs by phone.",
  "Your new debit card is in the post.",
  "The interest rate on our Junior Saver drops to 2.9% AER from 1 March.",
  "The central bank left interest rates unchanged on Thursday.",
  "The Hollowmere overdraft rate is 19.9% EAR variable.",
  "Fennbridge's yearly management charge is 0.25% of your portfolio.",
  "Investments can lose value, so you could finish with less than you started with.",
  "If an offer promises to make you rich fast, it is almost certainly a fraud.",
  "Fennbridge has hired a new head of compliance.",
  "Hollowmere opened a branch in Cardiff this week.",
  "Our annual report is published on 14 March.",
  "Fresh bread daily, 3 euros a loaf.",
  "The garden centre is open until 6pm on Sundays.",
  "Mobile banking will be down for maintenance on Sunday from 2am to 4am.",
  "We are moving our phone lines to a new number next month.",
  "Your annual tax statement is now available to download.",
  "A flat white and a croissant for 5 dollars before 9am.",
  "Fennbridge's offices are closed on 25 and 26 December.",
  "Hollowmere employs 1,200 people across six towns.",
  "Car parking at the station costs £7 a day.",
  "Dog grooming, 30 pounds a visit, nails included.",
  "We have changed our opening hours: branches now close at 4pm on Fridays.",
  "Fennbridge published its sustainability report today.",
  "Hollowmere's phone team answers from 8am until 8pm, Monday to Saturday.",
  "Never move money because a caller tells you your account is at risk.",
  "Fennbridge's revenue was £48 million in the year to June.",
  "Cinema tickets are half price on Wednesdays.",
  "Paying by standing order? The date can be changed in settings.",
  "We lowered our dealing fee from £8 to £5 in October.",
  "The gym costs 25 euros a month and there is nothing to pay for joining.",
  "Your PIN reminder will arrive by post within a week.",
  "Fennbridge will hold its annual general meeting in Bristol on 9 May.",
  "A second-class stamp now costs 87p.",
  "Complaints can be sent to our customer team by email or post.",
  "Hollowmere's mobile app now lets you sign in with a fingerprint.",
  "School fees are due on the first day of term.",
];

describe("twelfth review: promises are flagged or handed back", () => {
  for (const line of PROMISES)
    it(line, () => {
      for (const c of MARKETS)
        expect(run(line, c).summary, c).not.toMatch(/^No rule matched/);
    });
});

describe("twelfth review: each promise gets the same kind of result in every market", () => {
  for (const line of PROMISES)
    it(line, () => {
      const flagged = MARKETS.map((c) => onWords(line, c).length > 0);
      expect(
        new Set(flagged).size,
        MARKETS.filter((_, i) => flagged[i]).join(","),
      ).toBe(1);
    });
});

describe("twelfth review: harmless lines are not flagged and not handed back", () => {
  for (const line of HARMLESS)
    it(line, () => {
      for (const c of MARKETS) {
        expect(onWords(line, c), c).toEqual([]);
        expect(run(line, c).unread ?? [], c).toEqual([]);
      }
    });
});

describe("twelfth review: the cases behind each fix", () => {
  it("does not read a smaller later sum or a firm's own profit as money growing", () => {
    for (const c of MARKETS)
      expect(
        onWords(
          "We made a profit of £12 million last year, down from £15 million.",
          c,
        ),
        c,
      ).toEqual([]);
    expect(onWords("Your £5,000 becomes £9,000 in a year.", "GB")).toContain(
      "ai-and-advertising-claims/money-shape-promise",
    );
  });
  it("reads firm sales news as news, and a holder's gain over a quarter as past performance", () => {
    for (const c of MARKETS)
      expect(onWords("Brindlemoor sales are up 8% this month.", c), c).toEqual(
        [],
      );
    expect(onWords("Your bags climbed 40% last quarter.", "DE")).toContain(
      "eu-mica/past-results",
    );
  });
  it('reads "borrow at 6%, put it in at 15%, keep the gap" as more than a loan line', () => {
    for (const c of MARKETS)
      expect(
        run("Borrow at 6%, put it in Fennbridge at 15%, and keep the gap.", c)
          .summary,
        c,
      ).not.toMatch(/^No rule matched/);
  });
  it('clears "thank you" and "arrives" only as admin and service', () => {
    expect(run("Thank you for banking with us.", "GB").unread ?? []).toEqual(
      [],
    );
    expect(
      run("Your grandchildren will thank you for the VYX you buy today.", "GB")
        .summary,
    ).not.toMatch(/^No rule matched/);
    expect(
      run(
        "Think of Fennbridge as a second pension that arrives in months, not decades.",
        "GB",
      ).summary,
    ).not.toMatch(/^No rule matched/);
  });
  it("does not read a price rise as a price call", () => {
    for (const c of MARKETS)
      expect(
        onWords("Our Plus plan is going to £5 a month from June.", c),
        c,
      ).toEqual([]);
  });
});
