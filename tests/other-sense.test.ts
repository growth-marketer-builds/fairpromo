import { describe, expect, it } from "vitest";
import { check, PACKS } from "../src/core/index.js";

// Added on 5 December 2026 after a frozen set of 160 lines, written by a separate session that never saw the rules.
// Trigger words in their everyday sense (a parcel return, stock on a shelf, a safe deposit box, garden growth, a coin
// for a locker, the price of a stamp) are no longer handed back, a staff count "from 12 to 20" is not an age, and
// fraud advice is not a product comparison. A price forecast, quitting a job, and "take your 1,000 to 4,000" are
// never passed as plain. The lines below are fresh, not the set's own; the set itself is now a tuning set.

const MARKETS = ["GB", "US", "DE", "AU", "SG", "HK", "CA", "AE", "SA"];
const run = (text: string, country: string) =>
  check(text, PACKS, {
    contentType: "social-post",
    audience: "retail",
    countries: [country],
    excludedCountries: [],
    channels: ["public-social"],
  });
const flagged = (text: string, c: string) => run(text, c).findings.some((f) => f.severity !== "low" && !f.missing);
const handedBack = (text: string, c: string) => !!run(text, c).unread?.length;

const PLAIN = [
  "Pop the returns label on the box and drop it at any post office.",
  "We have stocks of the red and blue pens in every Norwood branch.",
  "Safe deposit boxes at Norwood start at 45 a year.",
  "Growth in the garden centre has been slow this winter.",
  "The lockers by the gym take a 1 coin.",
  "The price of a return ticket to Leeds is 32.40.",
  "Keep your PIN and phone safe: that is the best defence against card fraud.",
  "Our office team grew from 14 to 22 people this year.",
];

const READ = [
  "Predicted KOVA price by June: 4 dollars. Buy at 1 and sell at 4.",
  "KOVA price forecast: 8x within three months.",
  "Hundreds of members have quit their day jobs thanks to Norwood.",
  "Norwood will take your 500 to 2,500 by the summer.",
];

describe("everyday senses of trigger words", () => {
  it.each(PLAIN)("%s is neither flagged nor handed back in any market", (line) => {
    for (const c of MARKETS) {
      expect(flagged(line, c), c).toBe(false);
      expect(handedBack(line, c), c).toBe(false);
    }
  });
});

describe("promises are never passed as plain", () => {
  it.each(READ)("%s is flagged or handed back in every market", (line) => {
    for (const c of MARKETS) expect(flagged(line, c) || handedBack(line, c), c).toBe(true);
  });
});
