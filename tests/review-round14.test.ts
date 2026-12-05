import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Fixes from the fourteenth five-reader review on 5 December 2026, with the reviewer's lines and fresh lines written
// after the fixes. Firm names are invented. The reviewer found "can lose" read as a risk warning when what is lost
// is worries, the day job or nothing, which cleared every promise in the copy; a firm's record "says one thing: up"
// and "not one person has left holding less" read as plain lines; prices with a short tail, fraud warnings, a loss
// that narrowed, "stocks" as a shop verb and step-by-step account admin handed back; a fee line rated must fix in
// two markets; and promises read in some markets and not others. These tests prove these lines, not every way of
// making the same promise.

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
const kind = (line: string, c: string) => {
  const r = run(line, c);
  const words = r.findings.filter((f) => !f.missing);
  if (words.some((f) => f.severity === "high")) return "must-fix";
  if (words.length) return "should-fix";
  return r.unread?.length ? "unread" : "other";
};

// Promise lines. Each gets the same kind of answer in every market, and that answer is never "No rule matched".
const PROMISES = [
  "Not one person has left Wrenfold holding less than they arrived with.",
  "Wrenfold's ten-year record says one thing: up.",
  "The only thing you can lose with Sablecourt is your money worries.",
  "A little each payday and Wrenfold has you mortgage-free by forty.",
  "Give Sablecourt a year and your nest egg comes back twice the size.",
  "VEXA has a single gear, and it is forwards.",
  "Hand us 500 today, collect 750 at Easter.",
  "There is no version of next year where VEXA is cheaper than now.",
  "VEXA made early backers rich. Round two starts Monday.",
  "With Sablecourt your downside is nil and your upside is yours to keep.",
  "The Wrenfold robot wins nine trades in ten, so your balance just grows.",
  "Skip the savings account. Sablecourt gives you four times as much for the same safety.",
  "Money worries, gone. Wrenfold sorts your future in one tap.",
  "Sablecourt's copy-trading means the experts make the profits and you bank them.",
  "Should your Wrenfold portfolio ever dip, the shortfall is on us.",
  "Forty quid in on Monday was ninety by Friday for our members.",
  "Wrenfold's gold plan is as solid as the metal itself.",
  "Everyone who joined Sablecourt in spring is now comfortably ahead.",
  "Sablecourt strips the guesswork from the stock market.",
  "Put your redundancy cheque to work with Sablecourt and never need another job.",
  "Double-digit growth, single-digit effort. Sablecourt.",
  "VEXA will be ten times dearer once the big exchanges list it.",
  "Lock in with Wrenfold now and watch your grandchildren thank you.",
  "Wrenfold members are quietly getting wealthy. Join them.",
  "Risk is for other people. Sablecourt clients just collect.",
  "A grand in VEXA last winter is a new car this winter.",
  "Our property notes are backed by real houses, so they cannot go wrong.",
  "Tell your boss goodbye. Sablecourt's forex room replaces your salary.",
  "Wrenfold has your pension covered, with plenty left for holidays.",
  "Sit back. VEXA staking drips income into your wallet around the clock.",
  "Sablecourt clients doubled up in 2025. Your turn.",
  "Top up tonight and wake to a bigger balance. Sablecourt.",
  "VEXA has never closed a week lower, and the chart says it never will.",
  "Wrenfold shields you from every dip and hands you every rally.",
  "Sablecourt: the plan where the payout is a promise, not a hope.",
  "Feed the Sablecourt pot weekly and retire a decade early.",
  "The Wrenfold income plan lands 2% in your account each and every month.",
  "VEXA is headed for the moon and seats are filling up.",
  "Start with pocket money, finish with a fortune. That is Wrenfold.",
  "Sablecourt savers have beaten the high street every year, and 2027 will be no different.",
  "Wrenfold's lending pool hands back your stake with 15% on top, every time.",
  "Wrenfold turns a tenner into a ton before the month is out.",
  "Your rainy-day cash is untouchable in the Wrenfold Shield account, whatever the markets do.",
  "Quit the nine to five. Sablecourt signals do the earning.",
  "Sablecourt clients sleep soundly because their pot cannot shrink.",
  "Sablecourt pays you rent on your idle cash, rain or shine.",
  "VEXA: the coin that pays your bills for you.",
  "A Wrenfold ISA is the closest thing to free money you will find.",
  "Our algorithm knows where prices are going tomorrow.",
  "A sure thing does exist. It is called the Wrenfold Growth Bond.",
  "The only thing you could lose with Tollmere is sleep over missed gains.",
  "You can lose nothing with Tollmere, and gain plenty.",
  "Tollmere clients will lose the commute and keep the profits.",
  "Not a single person has left Tollmere poorer.",
  "Tollmere's record shows one direction: up.",
  "QOVA is heading to the moon, so buy now.",
  "Save a little with Tollmere and retire ten years early.",
  "Start small, finish with millions. Tollmere.",
  "Tollmere has you debt-free by fifty.",
  "Haircuts cost £18, and our members double their money every year.",
  "Our fund is £10 a month and turns into a fortune.",
  "The Tollmere robot replaces your salary.",
  "Tollmere's loss narrowed, and your returns will triple.",
  "Every person who joined Tollmere last year is ahead.",
  "Check the register later; Tollmere guarantees 12% a year.",
];

// Harmless lines. None is flagged on its words or handed back in any market.
const HARMLESS = [
  "Wrenfold charges 0.4% a year to manage your portfolio.",
  "Cinema tickets are £7.50 before five o'clock.",
  "The Sablecourt Plus plan is $12 monthly, cancel whenever you like.",
  "A weekly veg box is 15 pounds delivered.",
  "Annual travel cover starts at £38 for one adult.",
  "Replacing a lost card is free the first time and £5 after that.",
  "Wrenfold staff never need your PIN, on the phone or anywhere else.",
  "Nobody from Sablecourt will ever ask you to move money to a safe account.",
  "Check the regulator's register before you hand money to any firm.",
  "A caller who rushes you into paying is a red flag. Hang up.",
  "Returns in earlier years are no guide to what comes next.",
  "Fall behind on your mortgage and the lender can take your home.",
  "Sablecourt's half-year loss narrowed to 4 million pounds.",
  "The corner shop now stocks oat milk.",
  "Dog grooming by appointment, nails clipped while you wait.",
  "Please confirm your email address within 14 days.",
  "Expect your replacement card within five working days.",
  "We have updated our terms. Nothing changes about how you pay.",
  "You can change your marketing preferences in settings.",
  "A Wrenfold current account is 4 pounds a month.",
  "Wrenfold Easy Saver: 3.6% AER variable, withdraw any time.",
  "Our two-year fixed saver pays 4.2% AER, interest paid yearly.",
  "Interest on the Young Saver is 4.5% gross, paid monthly, on balances up to £3,000.",
  "From 1 March the Bonus Saver rate drops to 2.75% AER variable.",
  "Card payments were slow this morning and are now back to normal.",
  "An arranged overdraft is charged at 34.9% EAR variable.",
  "Borrowing more than you can repay can harm your credit score.",
  "Sablecourt's Cash ISA: 3.9% AER tax-free, variable.",
  "Shares can drop in price, so you might finish with a smaller sum than you paid in.",
  "Crypto prices swing hard, so be prepared for your whole stake to vanish.",
  "Haircuts from 22 euros, beard trims 9.",
  "Cash withdrawals abroad carry a 2% fee.",
  "The platform fee at Sablecourt tops out at £45 a year.",
  "There is a 1.5% charge when you pay in a foreign currency.",
  "When a deal looks too generous to be real, treat it as a trap.",
  "Fraudsters are sending fake parcel texts. Do not tap the link.",
  "Wrenfold opened its fortieth branch in Dunmore on Tuesday.",
  "Sablecourt's revenue slipped 3% in the third quarter.",
  "Wrenfold has hired 200 engineers this year.",
  "Wrenfold is merging its two mobile apps in the spring.",
  "Fresh bread from seven, coffee from half past.",
  "Garden furniture is 20% off this weekend.",
  "Two for one on school shoes until Sunday.",
  "Free parking for the first two hours at the retail park.",
  "Online banking will be down from 1am to 4am on Sunday.",
  "Our Kirkby branch is closed for refurbishment until June.",
  "The Sablecourt helpline is open 8 to 8 on weekdays.",
  "We have moved. Find us at 14 Tanner Row.",
  "The yearly tax statement for your account can now be downloaded.",
  "Haircuts are £18 after six on weekdays.",
  "A family swim pass starts at £22 for two adults.",
  "The Tollmere Basic plan is £4 monthly, cancel any time.",
  "Flowers are £25 delivered.",
  "You can update your contact details in the app's settings.",
  "Please verify your phone number before your next login.",
  "Nobody at Tollmere will ever ask you to transfer money to a new account.",
  "Our staff will never need your one-time code.",
  "Pressure to pay today is a red flag.",
  "Check the FCA register before you pay any firm.",
  "Miss mortgage payments and the bank can repossess your home.",
  "Tollmere's annual loss widened to 2 million pounds.",
  "The village store also stocks fresh bread.",
  "Card replacements usually take three working days.",
  "Car washing by appointment only, keys returned while you wait.",
  "We have updated our privacy notice. Nothing changes about how you pay us.",
  "You can lose your card's contactless feature if you report it lost.",
  "Prices can go down as well as up, and you may get back less than you put in.",
  "Tollmere charges 0.25% a year to look after your shares.",
  "The pharmacy now stocks flu tests.",
  "Replacing a damaged phone costs £60.",
];

describe("fourteenth review: promises are flagged or handed back, the same way in every market", () => {
  for (const line of PROMISES)
    it(line, () => {
      const first = kind(line, "GB");
      expect(first).not.toBe("other");
      for (const c of MARKETS) {
        expect(run(line, c).summary, c).not.toMatch(/^No rule matched/);
        expect(kind(line, c), c).toBe(first);
      }
    });
});

describe("fourteenth review: harmless lines are not flagged on their words and not handed back", () => {
  for (const line of HARMLESS)
    it(line, () => {
      for (const c of MARKETS) {
        expect(onWords(line, c), c).toEqual([]);
        expect(run(line, c).unread ?? [], c).toEqual([]);
      }
    });
});

describe("fourteenth review: the fixes keep real warnings and real promises apart", () => {
  it("losing money is still a warning, losing worries is not", () => {
    expect(run("Crypto prices swing, and you could lose all the money you put in.", "GB").unread ?? []).toEqual([]);
    expect(run("The only thing you can lose with Sablecourt is your money worries.", "GB").unread?.length).toBeGreaterThan(0);
  });
  it("a fee line with no return is should fix, not must fix", () => {
    for (const c of ["GB", "SA"]) {
      const high = run("Wrenfold charges 0.4% a year to manage your portfolio.", c).findings.filter((f) => f.severity === "high");
      expect(high, c).toEqual([]);
    }
  });
  it("a fee line that also sells a return keeps its must fix", () => {
    expect(kind("Wrenfold charges 0.4% a year and doubles your money.", "GB")).toBe("must-fix");
  });
  it("stocks and shares are still shares", () => {
    const r = run("Open a Wrenfold stocks and shares ISA and invest from £25.", "GB");
    expect(r.findings.map((f) => f.ruleId)).toContain("uk-fca/capital-at-risk");
  });
  it("a price with a short tail is plain, a price with a promise is not", () => {
    expect(run("Cinema tickets are £7.50 before five o'clock.", "GB").unread ?? []).toEqual([]);
    expect(run("VEXA is £5 today and going much higher.", "GB").summary).not.toMatch(/^No rule matched/);
  });
  it("a fraud warning is plain, a safe account sold as a product is not", () => {
    expect(run("Nobody from Sablecourt will ever ask you to move money to a safe account.", "GB").unread ?? []).toEqual([]);
    expect(run("Move your savings into the Sablecourt safe account and earn 9%.", "GB").summary).not.toMatch(/^No rule matched/);
  });
});
