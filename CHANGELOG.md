# Changelog

Dates are the day the work was committed. FairPromo was called PromoProof until 4 December 2026. Only 0.1.8 and 0.2.0 have git tags; the other versions are dated from their release commits.

## Unreleased

Package version 0.2.1 on main.

- The optional AI second read now defaults to gpt-6.2-sol and gemini-3.8-flash, since gpt-5 shuts down on 11 December and Gemini 2.5 Pro is closed to new users. You can still name any model.
- From a fresh set of 23 real UK and US ads that regulators ruled on: credit ads that make borrowing sound stress-free or tie it to Christmas, Black Friday or the sales; "free" and "no fees" claims under FINRA; adviser ratings such as "Top 12 Financial Advisor" with no date; share prices told as "was 30p, now £3.55". A representative APR written "APR is 42.6%" is now recognised, and an APR shown only because of a speed or reward claim no longer asks for a full example.
- A weekly or monthly price is now read in its own sentence and gets one of three answers: a cost of credit (asks for the representative example), an everyday bill (left alone), or unclear (handed back for a person to read), so a gym, phone or energy price in copy that also mentions loans is no longer flagged as credit.
- US copy now gets the "no rules for US credit card ads yet" note for named cards and card perks (sign-up bonuses, statement credits, lounge access), and not for loan ads that pay off cards, budgeting apps or HSA and insurance cards.
- UK credit rules re-checked against the FCA's November 2026 changes to CONC 3 (PS26/24). None of the rules FairPromo uses were removed. Two citations moved to the clear, fair and not misleading rule, and the security check already accepts the "is likely to be required" wording that starts on 23 February 2027.
- Added "Nothing to check" for empty files, with exit code 2.
- Added `fairpromo --version`.
- Bad option values (such as `--fail-on bogus`) now stop with a short error before any report.
- `npm run demo` now says so, and suggests `PORT=<number>`, when the port is taken.
- Fixed the rule counts in docs/packs.md, and added a test so they cannot drift.
- Added a test that the page's content security policy only lets it connect to itself and the three AI companies.
- README: clearer command line notes, licence wording, plain explanations of terms, and a non-affiliation line.
- Site: a note on the first screen that no qualified compliance professional has reviewed the rules.
- Added SECURITY.md, CODE_OF_CONDUCT.md and this file.
- "Guarantee" said of support, parking or a refund is no longer flagged; said of money, returns or a product it still is.
- Now flags "the easiest way to buy", "our clients always make money" and "the safest asset" as claims.
- A bare rate with no word about borrowing no longer asks for a credit example.
- Contributions now come in under the project licence with a sign-off, not a separate licence.
- Rule fixes from later reviews: more ways of promising a return, denials read per sentence, look-alike letters, plain price and rate lines left alone, UK banned-ad wording, art, wine and whisky sold as investments.
- A line no rule read is marked "Not fully read". The Action now fails on those lines by default.
- A check with no finding now says "No rule matched. This is not a sign-off." and never calls the copy clean.
- Rewrites and a five-reader review before sign-off.

## 0.2.0 (4 December 2026)

- Renamed to FairPromo, with a new logo and colours.
- 268 rules, with new credit, US, EU, UAE, Singapore, Hong Kong, Australia, Canada and Saudi Arabia depth.
- Each kind of problem matched by its parts, and product rules run from the settings.
- Fixes from two end-to-end reviews of the demo and the rules.
- Optional AI second read, with your own key.
- Downloads open cleanly in Word and Excel, and every control has a name for screen readers.

## 0.1.8 (3 December 2026)

- Canada, Asia Pacific and Middle East packs.
- Demo videos refreshed, and every problem in the copy numbered.
- Roadmap added, and feedback moved to Discussions.

## 0.1.5 (3 December 2026)

- Cleaner footer, numbered examples, and an audit record that lists what changed.

## 0.1.4 (3 December 2026)

- Rotating examples on the first screen, plainer wording, and a LinkedIn example.

## 0.1.3 (2 December 2026)

- Paste box starts small and grows with the copy.
- Redesign of the demo as a proofreading desk.

## 0.1.2 (2 December 2026)

- Asks for the type of copy when it cannot be guessed.
- Eleven more risky lines caught.

## 0.1.1 (2 December 2026)

- A clean result stays neutral, and the page says plainly how the rules were checked.
- Sixteen more risky lines caught from the final review.

## 0.1.0 (2 December 2026)

- First release: the rules engine, the live demo on GitHub Pages and the GitHub Action.
