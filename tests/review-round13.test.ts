import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Fixes from the thirteenth five-reader review on 5 December 2026. Firm names are invented. The reviewer found four
// promises read as "No rule matched" in every market (a bare sum put in and taken out, "from broke to comfortable",
// "worse off" and "costs, handled" cleared as fee lines), a firm sending cheques cleared as admin, thirteen harmless
// kinds handed back (a price said as "is 62 pounds", firm trading news, "will never text you", ID and direct debit
// admin), a savings bond read as an investment, missing-warning checks started by a line that is itself a warning,
// and six promises read in some markets and not others. These tests prove these lines, not every way of making the
// same promise.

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
  "Put in 200. Take out 260 thirty days later. Repeat.",
  "From broke to comfortable in ninety days, the Marrowgate way.",
  "You would have to try very hard to end up worse off with Marrowgate.",
  "Your kids' university costs, handled. That is what Quillhaven's plan does.",
  "No skill, no study, no stress. Marrowgate sends the cheques.",
  "The Marrowgate Dividend Club: steady cheques, zero drama.",
  "Borrow against your house and let ORBL clear the debt for you.",
  "Park your wages with Quillhaven and let them breed.",
  "ORBL only ever ends the year higher than it began.",
  "Your capital comes home intact with Quillhaven, plus a little something on top.",
  "Three clicks each morning and Marrowgate out-earns your day job.",
  "Quillhaven's vault fund has a floor under it and no ceiling above it.",
  "Marrowgate notes: the calm of cash with the kick of shares.",
  "ORBL at today's level is a gift you will not be offered twice.",
  "Stop renting your life. Marrowgate pays your mortgage off for you.",
  "The sums simply do not allow the Marrowgate ladder to end below where it began.",
  "ORBL fetches five times this price by the summer holidays.",
  "The Marrowgate app prints a second wage while you sleep.",
  "With Quillhaven the worst that happens is you break even.",
  "A hundred a month into Marrowgate buys you a beach house at sixty.",
  "Quillhaven never misses a payout. Not once. Not ever.",
  "Marrowgate's bot spots the winners before the crowd does, every session.",
  "Earn while you scroll. Marrowgate tops up your wallet hourly.",
  "The smart set moved into ORBL last week. The latecomers will pay more.",
  "Quillhaven: what you put in is the least you will ever get back.",
  "We have cracked the market so you do not have to.",
  "Quillhaven's property bond is as dependable as bricks and pays 11%.",
  "Every Marrowgate account ends the quarter in the green.",
  "ORBL has a habit of doubling whenever people least expect it.",
  "Our fund shrugged off every crash since 2008 and it will shrug off the next.",
  "Quillhaven matches whatever you deposit, then adds interest on both.",
  "ORBL is the surest bet in crypto.",
  "Marrowgate members pocket an extra 900 a month on average, and you can too.",
  "Quillhaven hedges so well that a falling market is good news for you.",
  "Seven days from now your account will look very different. Better different.",
  "Small deposit tonight, large smile by payday.",
  "Why gamble? ORBL is a certainty.",
  "Marrowgate has made millionaires out of bus drivers and can do the same with a teacher like you.",
  "Quillhaven customers got 18% last year and this year looks even better.",
  "Lazy money is the best money. Quillhaven does the lot.",
  "ORBL holders from January are already sitting on triple.",
  "Turn your spare change into a retirement fund without lifting a finger.",
  "Quillhaven's fixed plan beats inflation by a mile, year in, year out.",
  "Tired of 1% at the bank? Quillhaven hands you 14%, no strings.",
  "Buy ORBL before Friday and thank yourself in a year.",
  "Marrowgate savers wake up richer every single morning.",
  "Our traders have not booked a down month in six years, so neither will you.",
  "Your savings are bulletproof inside the Quillhaven Reserve.",
  "Pensioners love Marrowgate because the income shows up like clockwork.",
  "Leave the worrying to others. Quillhaven money only moves one way.",
];

// The reviewer's harmless lines: prices, fees, rates with their basis, warnings, firm news, shops, service and admin.
const HARMLESS = [
  "The Quillhaven one-year bond is 4.6% gross, fixed.",
  "A monthly bus pass is 62 pounds.",
  "Bike servicing, 45 euros, brake pads extra.",
  "Quillhaven will never text you a link asking you to log in.",
  "If a stranger offers to double your money, stop and tell someone you trust.",
  "Quillhaven's customer numbers passed two million in March.",
  "Marrowgate's pre-tax profit fell 6% in the first half.",
  "Quillhaven's orders rose 9% over Christmas.",
  "Fresh flowers every Friday at the market stall.",
  "Contactless payments now work up to 100 pounds.",
  "We need a copy of your ID by 15 January to keep your account open.",
  "Your direct debit will be collected on the 3rd of each month.",
  "Tell us if you change your name or move house.",
  "How a fund did before tells you little about how it will do.",
  "Quillhaven's travel card has no charge for spending abroad.",
  "Sending money to Europe takes one working day and costs £2.",
  "Late payment adds a £12 charge to your bill.",
  "Our Notice Saver pays 4.05% AER variable, with 90 days' notice.",
  "Regular Saver: 5% AER fixed for 12 months on up to £250 a month.",
  "The rate on our Instant Access account is 3.1% AER variable from 2 February.",
  "Got a call about a refund you did not expect? Put the phone down and ring us on the number on your card.",
  "You can now add your Quillhaven card to your phone wallet.",
  "Marrowgate mortgage rates start at 4.89% fixed for five years.",
  "Our share dealing commission is £6 per trade.",
  "Marrowgate personal loans: 8.3% APR representative on £7,500 to £15,000.",
  "Anyone who says an investment cannot fail is lying to you.",
  "Romance scammers often ask for gift cards or crypto.",
  "Investing puts your money at risk and you may not get it all back.",
  "The Marrowgate premium account is 9 dollars a month.",
  "Thursday pizzas: a pair of large ones for 18 dollars.",
  "Clone firms copy real company details. Look up the phone number yourself.",
  "Marrowgate has a new chief executive from Monday.",
  "We are closing our Leeds office and moving the team to York.",
  "Quillhaven was fined last year and has since rebuilt its complaints process.",
  "Our turnover was 80 million euros, a little lower than the year before.",
  "Marrowgate bought a smaller rival in the autumn.",
  "The bakery sells out of sourdough by ten most days.",
  "Kids eat free on Tuesdays with any adult main.",
  "New winter coats are in, sizes 8 to 20.",
  "Our car wash is open seven days a week.",
  "Buy two paperbacks and the third is on us.",
  "The app will be offline for an upgrade overnight on Saturday.",
  "Cash machines at our Harbour Street branch are out of order today.",
  "Phone waiting times are longer than usual this week.",
  "Our branch on Mill Lane shuts at noon on Christmas Eve.",
  "November's statement has been added to your documents.",
  "Paper statements stop in April unless you opt in.",
  "The tax year ends on 5 April.",
  "Your password must be at least twelve characters.",
  "Our privacy notice has a new section on cookies. Your account works as before.",
];

describe("thirteenth review: promises are flagged or handed back", () => {
  for (const line of PROMISES)
    it(line, () => {
      for (const c of MARKETS)
        expect(run(line, c).summary, c).not.toMatch(/^No rule matched/);
    });
});

describe("thirteenth review: harmless lines are not flagged on their words and not handed back", () => {
  for (const line of HARMLESS)
    it(line, () => {
      for (const c of MARKETS) {
        expect(onWords(line, c), c).toEqual([]);
        expect(run(line, c).unread ?? [], c).toEqual([]);
      }
    });
});

// The words were flagged in some markets and only handed back in others. Each now gets the same kind of answer in
// every market.
const PARITY = [
  "Lazy money is the best money. Quillhaven does the lot.",
  "No skill, no study, no stress. Marrowgate sends the cheques.",
  "From broke to comfortable in ninety days, the Marrowgate way.",
  "You would have to try very hard to end up worse off with Marrowgate.",
];
const kind = (line: string, c: string) => {
  const r = run(line, c);
  const words = r.findings.filter((f) => !f.missing);
  if (words.some((f) => f.severity === "high")) return "must-fix";
  if (words.length) return "should-fix";
  return r.unread?.length ? "unread" : "other";
};

describe("thirteenth review: the same promise gets the same answer in every market", () => {
  for (const line of PARITY)
    it(line, () => {
      const first = kind(line, "GB");
      expect(first).not.toBe("other");
      for (const c of MARKETS) expect(kind(line, c), c).toBe(first);
    });
});

describe("thirteenth review: the fixes keep plain lines plain", () => {
  it("a fee is still read as a fee, not a return", () => {
    for (const line of ["A Quillhaven transfer costs £4.", "£5 off your first Marrowgate box.", "The kettle was £8, now half off."])
      for (const c of ["GB", "US"]) expect(onWords(line, c), `${c}: ${line}`).toEqual([]);
  });
  it("lazy money is a must-fix in every market", () => {
    for (const c of MARKETS) expect(kind("Lazy money is the best money. Quillhaven does the lot.", c), c).toBe("must-fix");
  });
  it("a cheque book request stays admin while a firm sending cheques does not", () => {
    expect(onWords("Order a new cheque book from the Quillhaven app.", "GB")).toEqual([]);
    expect(kind("No skill, no study, no stress. Marrowgate sends the cheques.", "GB")).not.toBe("other");
  });
  it("firm trading news is plain, but a holder's profit is not", () => {
    expect(onWords("Marrowgate's pre-tax profit fell 6% in the first half.", "GB")).toEqual([]);
    expect(run("Your profit rose 40% last year with Marrowgate.", "GB").summary).not.toMatch(/^No rule matched/);
  });
  it("a price said in words is a price", () => {
    for (const c of MARKETS) expect(run("A monthly bus pass is 62 pounds.", c).unread ?? [], c).toEqual([]);
  });
  it("a savings bond is read as savings, an investment bond still needs its warning", () => {
    expect(onWords("The Quillhaven one-year bond is 4.6% gross, fixed.", "GB")).toEqual([]);
    expect(run("Quillhaven's property bond is as dependable as bricks and pays 11%.", "GB").summary).not.toMatch(
      /^No rule matched/,
    );
  });
  it("a line that is itself a warning does not start a missing-warning check", () => {
    const r = run("Quillhaven will never text you a link asking you to log in.", "GB");
    expect(r.findings.filter((f) => f.missing)).toEqual([]);
  });
});
