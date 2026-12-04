# Results

How PromoProof was tested, where it fails, and what changed because of it. Numbers come from
`npm run bench`, rules engine only. The raw output is in [bench/results.json](../bench/results.json).

## Current results

Run 13, 3 December 2026. 51 documents written for four of the six personas: Priya, Lena, Marcus and
Daniel.

| Pack | Planted problems | Caught | Catch rate | Findings | False alarms | Clean documents with a high flag |
| --- | --- | --- | --- | --- | --- | --- |
| ai-and-advertising-claims | 5 | 5 | 100% | 5 | 0 | 0 of 13 |
| au-asic | 6 | 6 | 100% | 6 | 0 | 0 of 1 |
| ca-ciro | 8 | 8 | 100% | 8 | 0 | 0 of 1 |
| eu-mica | 8 | 8 | 100% | 8 | 0 | 0 of 1 |
| hk-sfc | 5 | 5 | 100% | 5 | 0 | 0 of 1 |
| saudi-cma | 5 | 5 | 100% | 5 | 0 | 0 of 1 |
| sg-mas | 7 | 7 | 100% | 7 | 0 | 0 of 1 |
| uae | 8 | 8 | 100% | 8 | 0 | 0 of 1 |
| uk-fca | 51 | 51 | 100% | 51 | 0 | 0 of 6 |
| us-finra | 12 | 12 | 100% | 12 | 0 | none in this set |
| us-sec | 10 | 10 | 100% | 10 | 0 | none in this set |

The six new packs have only five to eight planted problems and one clean document each, so their
numbers say the rules work on the cases written for them, not much more.

Each run below is kept as it was, newest first, so the numbers in older runs are what the engine
scored at the time.

## Run 15, 4 December 2026: five buyers and a final reviewer tried it cold

Five reviewers played real buyers: a social lead at a crypto exchange, a content marketer at an asset
manager, a compliance reviewer at a bank, a marketing director at a US fintech and a first-time
visitor with ADHD. They found four problems worth fixing before anything else.

1. **The wrong rules ran.** A fund ad for Germany was checked against the EU crypto rules (MiCA),
   and a UK payments app picked for the US was checked against SEC rules. PromoProof now works out
   what the copy promotes (investments, crypto, savings, payments or credit), asks on the questions
   page with its guess filled in, and runs only the rules written for that.
2. **A silent all-clear.** Copy for a country with no rules, such as Japan, came back with "no
   issues found". The page, the Word file and the command line now say plainly what was not checked,
   and the command line exits with code 1 for a country with no rules.
3. **A correct savings ad got a must-fix.** "Your rate is guaranteed for the full term" on a
   fixed-rate saver is a fair description, so it no longer counts as a guarantee claim.
4. **The Word file did not match the signed text.** It added warnings the writer never chose. It
   now adds only what the writer added, and a test checks that accepting every tracked change gives
   exactly the text that was signed off.

The test set numbers above did not change. The first try at product detection missed four crypto
problems in the test set, because "stacking SOL", "$KORA" and "virtual asset" were not read as
crypto. Tickers and those words are now read, and all four are caught again.

## Run 15, 4 December 2026: UK and US credit rules

Two new packs: 18 UK rules from the FCA's consumer credit sourcebook (CONC 3), with one from its
mortgage rules (MCOB 3A), and 6 US rules from Regulation Z (12 CFR 1026.24), each read against the
official text on 4 December. They cover credit
"regardless of status", the representative example and APR, the high-cost short-term credit warning,
lower monthly repayments, buy now pay later risks, US trigger terms and rates stated as an annual
percentage rate. Mortgages, US credit card ads and US state lending laws are not covered yet, and the
page says so.

The rules were tuned on four sets of credit ads, 76 in all, each written by a reviewer who never
saw the rules ([first](../bench/blind/credit-2026-12-04.json),
[second](../bench/blind/credit-2026-12-04-b.json), [third](../bench/blind/credit-2026-12-04-c.json),
[fourth](../bench/blind/credit-2026-12-04-d.json)). The fourth was written to be hard for a
keyword list, with slang and paraphrase. Every miss was fixed, and all four sets now run as
regression tests on every change: 140 planted problems caught, and no flags of any kind on the 23
clean ads. They are not blind any more. Pattern rules can still miss new wording, which is why
each flag is a first pass for a person to review, not a sign-off. A fresh blind set the rules
have never seen is the real measure, and its result will be published here.

## Run 14, 4 December 2026: fresh copy from three new marketers

Three pieces were written the way a marketer would, without looking at the rules first: a UK crypto
welcome email, a US robo-adviser landing page and a UK buy now, pay later social post. They found
five misses. "A low-risk way to build wealth", "your coins are kept safe" and "so you never have to
worry" were not read as safety claims, which the FCA treats like "secure" or "protected" (COBS
4.2.5G) and FINRA as promissory (Rule 2210(d)(1)(B)). "Gone up more than 100% in the last two years"
was not read as past performance in the UK, and "beating the market" was not read as a comparison
in the US. All five are now caught, with tests, and "our lower-risk portfolio holds more bonds"
still passes. The test set numbers above did not change.

The buy now, pay later post came back clean because PromoProof did not check credit promotions then.
Credit rules were added the same day: see run 15.

## Run 13, 3 December 2026: the Canadian mutual fund warning and more formats

Canada's securities rules for mutual funds, National Instrument 81-102, say every sales
communication for a mutual fund must carry a set warning about commissions, fees, the prospectus,
no guarantee and past performance (section 15.4(3)), and a longer version when it shows returns
(section 15.4(6)). The pack only checked how returns were shown, not the warning itself. Both rules
were read in the consolidated text published by the Financial and Consumer Services Commission of
New Brunswick, consolidated to 22 April 2026, and added with the official wording as the fix.
Money market funds are left out, since they carry a different warning. Daniel's Toronto fund post
now gets the longer warning flagged, and his clean version carries the short one.

The same run added three kinds of copy marketers send every week but the tool did not name: text and
app messages, webinar and event invites, and factsheets alongside decks. Video scripts were already
checked, and are now called video or podcast scripts. Three documents were added, one for each: a
30-second video ad script, a text message about an ISA and a US webinar invite. Writing them found
one miss. "Our managers expect it to keep paying 8% a year" was not read as a prediction under FINRA
Rule 2210. It now is, while "expect to pay a 0.25% fee" and "we expect to keep paying our partners"
still pass.

## Run 12, 3 December 2026: six new countries

Sixteen documents were added for the new packs: Lena's exchange launching in the UAE, Singapore,
Hong Kong and Canada, Daniel's funds in Hong Kong, Singapore, Riyadh, the DIFC and Toronto, and
Priya's app in Australia. Writing them and the tests turned up six problems, all fixed before this
run:

1. **Missed forecasts.** "Will deliver 10% next year" and "will rise 10%" were not caught in Saudi
   Arabia or Canada. A "will" followed by a return figure now counts as a promise.
2. **Missed safety claim.** "Your money is safe" was not caught in Canada. It now is.
3. **Missed crypto claim.** "Prices only go up" was not caught in Singapore, only "goes up". Both are
   caught now.
4. **False alarm.** "$0 brokerage. Other fees and costs apply" was still flagged in Australia, because
   the check only knew "other fees apply". Both wordings now clear it.
5. **Double flag.** "No risk" in Singapore crypto copy was flagged twice, once under the crypto rules
   and once under the fund rules. It now shows once, under the crypto rule.
6. **A fix that did not clear its own flag.** The UAE professional-only line did not satisfy the
   check when the audience was set to institutional. It now says "not for retail clients" as well.

A separate review then ran about 70 clean sentences through the new packs and read each rule
against its source. It found more, all fixed with a test for each:

1. **Fixes that did not clear their own flag.** The UAE firm status line kept its flag while its
   placeholder was still in, and VARA's risk disclaimer was cleared by "extremely volatile" alone.
   The line now clears the check, and the disclaimer must cover losing value in full or in part,
   extreme volatility and losing all the money invested.
2. **False alarms on ordinary copy.** "We promise to reply within one business day", "secure income
   planning tool", "free investing course", "great for anyone starting out", "see the comments for
   details of our next event", "get your bitcoin wallet now", "account tokens", "investor relations",
   "the economy's expected growth" and "the best place to learn about crypto" no longer flag. Crypto-only
   copy in Singapore is no longer asked for the fund statement.
3. **Misses.** "Earned 9.1%" now counts as past performance, "5% APY, guaranteed" is caught with the
   guarantee after the figure, a Canadian forecast followed by "you could profit" is no longer
   excused by the word "could", and Canadian fund performance needs the 1, 3, 5 and 10 year figures
   rather than the first two.
4. **Wording that went beyond the source.** Three explanations said more than the quoted rule. They
   now match it, and the Hong Kong platform rule links to the platform guidelines themselves.

## Run 11, 2 December 2026: the last miss and the last false alarm

1. **Miss fixed.** "Your Growth Pot could be worth 20% more by next summer" never says invest, fund
   or shares, so the capital at risk check did not run. A promise that a pot or balance "could be
   worth" or "could grow by" a percentage now counts as investment copy.
2. **False alarm fixed.** A quarterly statement email that mentions "how each fund has moved" was
   asked for a capital at risk line. A statement, tax certificate or contract note sent to an
   existing customer is a service message, not a promotion, so it is now left alone, unless it
   also sells, for example "top up now".

Each fix has two new tests with wording the 32 documents do not use. The benchmark is now 73 of 73
planted problems caught with no false alarms. Read that with care: both fixes were written after
seeing these two failures, so this set no longer shows how PromoProof does on copy it has never
seen. Run 10 below shows fresh phrasing still slips through. An independent test set is the next
honest measure.

## Run 10, 2 December 2026: two more rounds of final review

The same final reviewer, Fable 5.2, came back twice with new copy of its own.

The second round ran 30 risky lines and 13 fine ones. Fixed, each with a test:

1. **False alarms.** "Past performance does not guarantee future results" and "is not a guarantee
   of" no longer get a guarantee flag. A login "security token" is no longer read as crypto. "FINRA
   endorses" no longer counts as a testimonial. Plain "authorised and regulated by the FCA" is no
   longer flagged unless the copy also mentions something the FCA may not regulate.
2. **Misses.** "Turn £100 into £1,000", "doubled their money", "FCA approved, so your crypto is in
   safe hands", "loading up before the halving", "we expect the portfolio to grow by 8%" (UK),
   "we told clients to buy at $40, now over $800", "22.4% gross", "10 straight years" (US), "early
   buyers will see 50x", "passive income for life" and "low risk, high reward" (MiCA). The MiCA
   warning check now needs words about losing money, not just the word "risk".

The third round reran all of those and wrote 15 new lines. Fixed, each with a test: "your coins are
insured" (UK and MiCA), "a steady 10%", "no catches", "paid out every single week" (UK, FINRA and
MiCA), an
Innovative Finance ISA "covered by the FSCS" (UK; cash ISAs still pass), "house prices only ever
rise" (UK), "had you invested $10,000 in 2015, you would have $84,000" (UK and SEC), "clients who
followed our picks made 43%" (SEC), "outperformed 99% of its peers" (FINRA), a token that "can
never fall below 1 euro" (MiCA) and an AI adviser that "never makes mistakes" (AI claims). When
PromoProof cannot tell what kind of copy it is, it now asks you to pick before it checks.

A fourth round reran every earlier line with no misses or false alarms left, then tried 15 new ones.
Seven new phrasings now get flagged, each with a test: "has never fallen in value", "the safest
investment platform", "getting rich" and "free spins" (UK), "retire a millionaire", "typically see
returns of 15%", "stocks that double", "our last five recommendations all gained" and "as safe as
a bank deposit" (US), and "paid whatever the market does" (UK, FINRA and MiCA). The reviewer's own
conclusion is the honest one: each round fixes the phrases it finds, and fresh phrasing still slips
through about half the time. Pattern rules have that limit. An independent test set will measure
it better than more rounds of the same reviewer.

Still open, and said here so nobody has to find it: "up 300% since launch" with nothing else gets
no performance flag in the US, and a token that pays "a share of exchange profits" gets no flag,
because that may make it a security, which is outside the MiCA pack. Every one of these rounds was
an AI review. A review by a qualified compliance professional is still to come.

The benchmark numbers did not change, because none of the 32 documents used these phrases.

## Run 9, 2 December 2026: a review from every side

A review that read the tool as a recruiter, a CEO, a CMO, a first-time user and a compliance officer
pasted its own risky crypto copy into the live demo. Five lines got no flag in the UK. Fixed, each
with a test, and each checked against the regulator's text first:

1. **Misses.** "Has never had a losing month" (UK, FINRA and MiCA), "Bitcoin will hit $250k next
   year" (UK and MiCA; FINRA already caught it), "Buy now" on crypto (UK urgency), "zero fees this month"
   on crypto (UK, a time-limited benefit under COBS 4.12A.9AG(2)), and "regulated and secure" (UK,
   COBS 4.2.5G).
2. **A new rule.** Offering crypto trading on borrowed money, "up to 100x", now gets a must-fix flag
   in retail UK copy. COBS 22.6.5R bans marketing crypto derivatives to retail customers. That makes 55 rules.
3. **Placement.** "Add it for me" now puts the UK crypto warning at the very top, as the fix text
   says, not after the line that triggered it.
4. **Word export.** After fixes, the summary counts what is still open, and fixed items say "Fixed
   in this draft" instead of asking for a fix that is already made.
5. **Plain claims.** The approval record is now described as what it is: a working record kept in
   the browser, not a secure audit trail.

A final review then pasted 33 risky lines of its own. Sixteen got no flag or missed the main claim.
Fixed, each with a test: presale urgency, "94% win rate", "can't go wrong", "always safe", "fully
secured" and beating "every high street bank" (UK), "zero downside" (UK and FINRA), beating
the S&P 500 "every year" and "about to explode" (FINRA), "our AI picks winning stocks" (AI claims),
and "guaranteed 20x at listing", "approved by the EU", "MiCA licensed, so your crypto is protected"
and "it only goes up" (MiCA). The MiCA risk warning check is now "Should fix", because Article
66(3) is a general duty to warn clients, not set wording for every advert. The same review doubted
two citations, COBS 4.2.1R(3) and FINRA Rule 2210(d)(1)(F). Both were read again on the regulators'
sites and are correct as cited.

The benchmark numbers did not change, because none of the 32 documents used these phrases. These
fixes are covered by tests, not by the benchmark.

## Run 8, 2 December 2026: a launch review

A last review before the public release tried its own copy in the demo and checked citations against
the rules. Fixed, each with a test:

1. **False alarms.** Extra plain-English risk lines no longer count as a reworded crypto warning
   when the prescribed warning is there in full. "A guaranteed rate for 12 months" on a fixed cash
   savings account is no longer flagged.
2. **Misses.** A testimonial signed with initials (SEC), "registered with the SEC, so you can trust
   us" (section 208(a)), "never had a losing year" (SEC), "our machine learning model predicts..."
   (AI claims), "the safe way to grow your savings" and "beating the FTSE 100" (UK).
3. **Citations.** The forecast rule now cites COBS 4.6.7R(1)(b), (ca) and (d), the parts on
   assumptions, good and bad scenarios, and the warning. The urgency rule now cites COBS 4.2.1R for
   urgency and COBS 4.12A.9AG(2) for time-limited offers. The three AI rules that rested on SEC or
   FTC press releases now cite the rule or statute those actions enforced.

The benchmark numbers did not change.

## Run 7, 2 December 2026: a third review

A third review of the same kind found that two run 6 fixes were only partial, and one made things
worse:

1. **FSCS.** Run 6 stopped flagging "protected" on any line that named the FSCS. That also hid
   "Your bitcoin is protected by the FSCS", which is false. The exception now applies to cash only,
   and lines about crypto or investments are checked as before.
2. **Service guarantees.** Run 6 only covered "guarantee to answer". "We guarantee 24/7 support" and
   "money-back guarantee" are now left alone too.
3. **Forecasts flagged as yields.** Run 6 only covered "expected to". "Projected returns of 6% to 8%"
   and "a target return of 5% to 9%" are now left to the forecast rule.

It also found new gaps, now fixed with tests: "guaranteed 8% returns" with the figure in the middle
(SEC, FINRA and EU), "FDIC-insured" claimed for crypto (FINRA), "will make investing simple" read as
a prediction (FINRA), a fixed savings rate asked to say it can fall (UK), and "the easiest money I
have made", "12% a year, every year", "I made £3,000 in a week" and "your crypto is safe" (UK).

Two things are said on screen now rather than fixed in rules: PromoProof has no US crypto rules, and
the EU pack covers MiCA only. When copy falls into either gap, the results say so, so a clean result
is not read as a clean bill of health. A US firm can also now say whether it is an adviser, a
broker-dealer or both, so it only gets the rules that apply to it.

The benchmark numbers did not change: none of the 32 documents used this wording, which is a reminder
that the set is small.

## Run 6, 2 December 2026: a second review, and press releases

A second review, by a separate AI agent given only the repository and asked to play a compliance
officer and a copy editor, tested PromoProof with its own risky copy. It found real gaps, and each fix below was checked
against the regulator's text first:

1. **US promises.** "Your money is safe with us" and "our token will 10x by summer" got no flag in
   the US. The SEC and FINRA packs now catch "safe" money and "will 10x" or "will double", and so do
   the UK and EU packs.
2. **One good year.** A new SEC rule, 17 CFR 275.206(4)-1(d)(2), flags adviser performance shown
   without one-, five- and ten-year results. The UK rule on performance periods had the five-year
   test the wrong way round ("up to the last five years"). It now asks for at least five years, or
   the whole time since launch, and no longer lets a single year pass.
3. **False must-fix flags.** "We guarantee to answer your call within 2 minutes", "protected by the
   FSCS" and a cash ISA with no investing in it were all flagged. They are not now, with tests.
4. **The distribution legend.** It cited a rule that does not require it. It is now a low-severity
   check that says plainly it is good practice, not an FCA rule.
5. **Crypto posts on X.** The FCA allows the short crypto warning only when the full warning itself
   is longer than the platform allows (COBS 4.12A.11R(2)). The advice now says to shorten your own
   words, not the warning.

The new rules found problems the answer keys had missed in two existing documents: a US factsheet
with one year of gross performance, and a UK fund email with one year of returns. Both answer keys
now list them. That is the third change to an answer key after a run, and like the others it
follows a change in what a rule checks, not a wish for a higher score.

**Daniel's press releases, first run.** Four new documents for Daniel, the PR manager at an asset
manager: a record-year release, an outlook release, a professional-only note and a clean release
about a hire. The first run caught 6 of 7 planted problems and raised 2 false alarms:

| What happened | Why | Fix |
| --- | --- | --- |
| Missed "is expected to return 7% in 2026" as a forecast | The forecast patterns only knew "expected returns" as a noun | Added "expected to", "set to", "aims to" and "targets" before a return |
| The same line flagged as a yield with no balance | A forecast return looked like a yield figure | The yield check now leaves forecasts to the forecast rule |
| A release about a new hire asked for a capital at risk statement | "Chief investment officer" counted as talk about investing | Job titles and "investment grade" no longer count |

After the fixes, every planted problem in Daniel's set is caught with no false alarms. The tuning was
done on the same documents, so these numbers are kinder than a fresh set would be.

## Run 5, 2 December 2026: one warning for crypto, and "is the best" claims

No new documents. Three changes came from a review of the demo by a separate AI agent with no part in the build:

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
| "Get rich slowly. Guaranteed income every month" flagged twice for promised returns | Both phrases are promises; the answer key only listed one | Added the second to the answer key. At the time, this was the only change made to the answer key after the first run |

### What it still gets wrong

- **Missed: "Your Growth Pot could be worth 20% more by next summer."** The forecast warning fires,
  but the capital at risk check does not, because "Growth Pot" is a product name and nothing in the
  sentence says "invest" or "fund". A pattern can only see words, not what a product is. This is the
  kind of gap the optional AI second read is for.
- **False alarm on a quarterly statement email.** "how each fund has moved" triggers the capital at
  risk check, which is high severity, on an email that is a service message and not a promotion.
  The engine cannot tell a promotion from a service message. Dismiss the flag with a reason; the
  reason goes into the approval record.

## Why these numbers are likely too kind

The same maintainer wrote the rules, the documents and the answer keys, and tuned the rules on this
set. Real copy is messier. An independent test set is the most useful contribution anyone could make.

## Next runs

Documents for the last two personas, Sarah (compliance) and Olivia (legal), and for the Canada, Asia
Pacific and Middle East packs as they ship. This page will keep every run, including the bad ones.
