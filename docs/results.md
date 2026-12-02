# Results

How PromoProof was tested, where it fails, and what changed because of it. Numbers come from
`npm run bench`, rules engine only. The raw output is in [bench/results.json](../bench/results.json).

## Current results

Run 5, 2 December 2026. 28 documents written for three of the six personas: Priya, Lena and Marcus.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| ai-and-advertising-claims | 5 | 5 | 100% | 5 | 0 | 0 of 6 |
| eu-mica | 8 | 8 | 100% | 8 | 0 | 0 of 1 |
| uk-fca | 34 | 33 | 97.1% | 34 | 1 (2.9%) | 1 of 5 |
| us-finra | 9 | 9 | 100% | 9 | 0 | none in this set |
| us-sec | 8 | 8 | 100% | 8 | 0 | none in this set |

Each run below is kept as it was, newest first, so the numbers in older runs are what the engine
scored at the time.

## Run 5, 2 December 2026: one warning for crypto, and "is the best" claims

No new documents. Two changes came from an outside review of the demo:

1. **One crypto warning, not two.** A crypto post with no warning was flagged twice: once for the
   prescribed crypto risk warning and once for a capital at risk statement. The prescribed warning
   already tells readers they could lose all their money, and the capital at risk check accepts it,
   so asking for both pushed writers to add a second warning the FCA does not ask for. The capital
   at risk check now stands down when a crypto warning check fires on the same copy. Two answer
   keys in Lena's set listed capital at risk and were updated to match. This is the second change to
   an answer key after a run, and it follows a change in what the rule is meant to do.
2. **"is the best" wording.** "The easiest place to buy it" and "this fund is the best in the
   market" were missed, because the ranking patterns only looked for "best" right before a product.
   The UK comparisons rule and the FINRA exaggerated claims rule now also catch "is the best",
   "we're the cheapest" and similar, with tests.
3. **"seen their money double".** A claim that investors doubled their money is a performance
   figure, so it now needs a period and source like any other. Found while checking the demo's press
   release, which was also rewritten so that, once fixed, it reads as copy a reviewer could approve.

The uk-fca numbers dropped from 36 planted problems to 34 because of the two answer key changes. The
miss and the false alarm are the same ones listed under run 1.

## Run 4, 2 December 2026: AI claims pack

28 documents. The AI pack runs on every document, whatever the market, so all 26 earlier documents
are also a test of it: it raised nothing on any of them. Two new documents are Priya's: an AI
investing app page with four planted problems, and a plain explanation of how an app uses machine
learning, which should only get the low "needs proof" check.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| ai-and-advertising-claims | 5 | 5 | 100% | 5 | 0 | 0 of 6 |

The first run raised the "needs proof" check on every line that said "our AI", three times on one
page. A claim that a product uses AI needs proof once, so that check now looks only for wording such
as "AI-powered", "powered by AI" and "uses AI".

## Run 3, 2 December 2026: EU MiCA pack

26 documents. Four new ones are EU versions of Lena's crypto posts: a token listing, a stablecoin
email offering interest, an influencer post and a clean post.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| eu-mica | 8 | 8 | 100% | 8 | 0 | 0 of 1 |

The first run missed the influencer post entirely, because "SOL" was not in the crypto word list,
and it showed a mistake in the answer key: that post has no risk warning, but the key did not list
one. Running it also showed that "feels risk-free" counted as a risk warning simply because it
contains the word "risk". All three are fixed: "SOL" is in the word list, "risk-free" no longer
satisfies the warning check, and the missing warning is in the answer key. Eight planted problems
is a small set, written by the rule author, so treat 100% as a smoke test.

## Run 2, 2 December 2026: US packs and a third persona

22 documents for three personas. The new five are for Marcus, the campaign lead at a bank that
markets investing in the UK and the US: a UK ISA email, a US brokerage landing page, a US performance
factsheet for financial professionals, a US tax-free fund ad and one US page with nothing planted
beyond the member name reminder.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| uk-fca | 36 | 35 | 97.2% | 36 | 1 (2.8%) | 1 of 4 |
| us-finra | 9 | 9 | 100% | 9 | 0 | none in this set |
| us-sec | 8 | 8 | 100% | 8 | 0 | none in this set |

The first run of the new documents missed "The best Stocks and Shares ISA in the UK", because the
ranking pattern allowed only two words between "best" and "ISA". It now allows three. Reading the
same pattern by hand showed it would also have flagged "Top up your ISA", so "top up" is now left
alone, with a test. A 100% catch rate on nine planted problems says little: the US documents were
written by the same person who wrote the US rules, on the same day.

When a document runs for the US, both US packs run, so a line such as "guaranteed returns" can be
flagged once by the SEC pack and once by the FINRA pack. That is correct for a firm that is both an
adviser and a broker-dealer, and noise for one that is only one of them.

## Run 1, 2 December 2026: first persona set

17 documents for two personas: Priya, a content marketer at a UK fintech app, and Lena, the social
lead at a crypto exchange. 13 documents have planted problems and 4 are clean.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| uk-fca | 31 | 30 | 96.8% | 31 | 1 (3.2%) | 1 of 4 |

### First run, before any tuning

The first run caught 25 of 30 planted problems and raised 3 false alarms. Each one pointed at a gap,
and each fix was checked against the FCA text before it went in:

| What happened | Why | Fix |
| --- | --- | --- |
| Missed "zero fees on your first stake" in a crypto post | Fee waivers for a first trade were not in the incentive patterns | Added them. COBS 4.12A.8G lists discounts on investments as incentives, and 4.12A.9AG(2) says a benefit tied to investing in the future is likely to be one |
| Missed "Don't miss out" on a memecoin post | The time pressure rule did not recognise "memecoin" as crypto | Made the crypto word list the same across all crypto rules |
| Missed the capital at risk statement on a staking post | "Staking" and "SOL" did not count as investment words | Added staking and common coin names |
| Missed the currency warning on "returned 15% in US dollar terms" | Only symbols such as $ and USD were recognised | Added dollars and euros written as words |
| False alarm on "Fees are 0.45% a year" as a yield claim | Any "% a year" figure counted as a yield | Fee and charge figures no longer count |
| "Get rich slowly. Guaranteed income every month" flagged twice for promised returns | Both phrases are promises; the answer key only listed one | Added the second to the answer key. This is the only change made to the answer key after the first run |

### What it still gets wrong

- **Missed: "Your Growth Pot could be worth 20% more by next summer."** The forecast warning fires,
  but the capital at risk check does not, because "Growth Pot" is a product name and nothing in the
  sentence says "invest" or "fund". A pattern can only see words, not what a product is. This is the
  kind of gap the planned AI review is for.
- **False alarm on a quarterly statement email.** "how each fund has moved" triggers the capital at
  risk check, which is high severity, on an email that is a service message and not a promotion.
  The engine cannot tell a promotion from a service message. Dismiss the flag with a reason; the
  reason goes into the approval record.

## Why these numbers are likely too kind

The same maintainer wrote the rules, the documents and the answer keys, and tuned the rules on this
set. Real copy is messier. An independent test set is the most useful contribution anyone could make.

## Next runs

The remaining four personas, and documents for the US, EU, Canada, Asia Pacific and Middle East
packs, come with those packs. This page will keep every run, including the bad ones.
