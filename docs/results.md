# Results

How FairPromo is tested, what the tests show today, and what they changed. Every number here comes
from the rules engine alone, with the optional AI second read turned off.

Every set on this page is a regression set: the rules were built and tuned against it. The scores
show that the rules still catch what they were tuned to catch, and still leave the clean lines alone.
They are not a blind measure of accuracy on copy nobody has seen.

## How it is tested

Two kinds of regression set run on every change.

1. **Market sets, one for every market.** Each set is about 20 ads, posts, emails and scripts originally
   written by an AI reviewer who had not seen the rules, in the way marketers really write: paraphrase, slang,
   numbers written in words, emojis, claims split across sentences, and lines that look risky but
   are fine. Each set has problems planted in it, with the exact words and the rule behind each, and
   about six clean ads that must not get a must-fix or should-fix flag. The sets are in
   [bench/reviewer-sets](../bench/reviewer-sets).
2. **The persona set.** 57 documents written for the personas in [personas.md](personas.md), with
   an answer key for every planted problem, and 54 clean lines that look risky but are fine
   (denials, disclaimers, defined terms such as the guaranteed minimum pension, and sourced awards),
   each in its own market. All are in [bench/cases](../bench/cases). `npm run bench` runs them.

Each market set was run once before the rules were changed for it. Every gap it found was fixed
with rules for the wording found and close variants of it, and each fix got its own tests with new
wording and a close line that must stay clean. A fix does not cover every way of saying the same
thing: the seventh review below shows how much fresh wording can still slip past. The sets then became permanent tests, so a later
change cannot lose what the rules catch today. Because the rules were tuned against them, these sets
are not blind. Only a set written after the rules are frozen, and never used to change them, would
measure accuracy on new wording.

## Current results, 6 December 2026

### Market sets: caught on the tuning set

| Market | Rules | Documents in the tuning set | Planted in the tuning set | Caught on the tuning set | Clean tuning ads with a must-fix or should-fix flag |
| --- | --- | --- | --- | --- | --- |
| UK investments and crypto (FCA) | 40 | 20 | 35 | 35 | 0 of 5 |
| UK and US credit, four sets | 20 UK, 6 US | 76 | 140 | 140 | 0 of 23 |
| US investments and crypto (SEC, FINRA) | 27 | 20 | 37 | 37 | 0 of 6 |
| EU crypto (MiCA) | 28 | 20 | 37 | 37 | 0 of 6 |
| UAE (VARA, DFSA, FSRA) | 28 | 20 | 36 | 36 | 0 of 6 |
| Singapore (MAS) | 21 | 20 | 35 | 35 | 0 of 6 |
| Hong Kong (SFC) | 23 | 20 | 36 | 36 | 0 of 6 |
| Australia (ASIC) | 23 | 20 | 36 | 36 | 0 of 6 |
| Canada (CIRO, CSA) | 32 | 20 | 35 | 35 | 0 of 6 |
| Saudi Arabia (CMA) | 25 | 20 | 35 | 35 | 0 of 6 |

Low "check" flags can still appear on clean ads. They are reminders, such as a reminder to confirm a
licence statement, not findings.

### Persona set and clean lines: caught on the tuning set

111 documents the rules were tuned on, `npm run bench`. A flag not in the answer key counts at any level.

| Pack | Planted in the tuning set | Caught on the tuning set | Findings on the tuning set | Flags not in the answer key | Clean tuning docs with a must-fix flag |
| --- | --- | --- | --- | --- | --- |
| ai-and-advertising-claims | 5 | 5 | 5 | 0 | 0 of 67 |
| au-asic | 6 | 6 | 6 | 0 | 0 of 11 |
| ca-ciro | 8 | 8 | 8 | 0 | 0 of 1 |
| eu-mica | 8 | 8 | 8 | 0 | 0 of 4 |
| hk-sfc | 5 | 5 | 5 | 0 | 0 of 1 |
| saudi-cma | 8 | 8 | 8 | 0 | 0 of 1 |
| sg-mas | 7 | 7 | 7 | 0 | 0 of 3 |
| uae | 8 | 8 | 8 | 0 | 0 of 1 |
| uk-fca | 53 | 53 | 53 | 0 | 0 of 26 |
| uk-fca-credit | 9 | 9 | 9 | 0 | 0 of 26 |
| us-credit | 4 | 4 | 4 | 0 | 0 of 19 |
| us-finra | 32 | 32 | 32 | 0 | 0 of 19 |
| us-sec | 13 | 13 | 13 | 0 | 0 of 19 |

These are counts, not rates, on purpose: the rules were tuned on these documents, so a percentage
would read as accuracy on new copy, which this set cannot show.

## What the market sets taught it

Writing rules from the rulebook catches the rulebook's own words. Real copy says the same thing a
dozen other ways. The market sets found these families, and each is now caught with tests:

1. **Promises in everyday words.** "No way to lose", "basically can't go wrong", "only picks
   winners", "your coins are protected from anything", "you can bank on more of the same".
2. **Numbers in words and slang.** "Two fifty" for a bitcoin price, "a hundred and twenty thousand"
   for a protection limit, ticker symbols and "stacking SOL" read as crypto.
3. **Claims split across sentences.** A forecast in one line and "you could profit" in the next, a
   guarantee after the figure ("5% APY, guaranteed"), a warning that sits only in a link.
4. **Approval in other words.** "Signed off by", "okayed by" and "blessed by" a regulator, not only
   "approved by".
5. **Past results presented as a guide.** Best trades and best accounts shown alone, results from a
   previous firm, hypothetical results without their assumptions.
6. **Required wording that is missing.** The set risk warnings in each market, the statements that
   a regulator has not reviewed the ad, and where they must sit.
7. **Fine copy that looked risky.** "Your rate is guaranteed for the full term" on a fixed-rate
   saver, "free investing course", "we expect to keep paying our partners", a correct deposit
   protection sentence. These pass, and tests keep them passing.
8. **Lines that deny a promise.** "Nobody can guarantee returns" and "there is no such thing as a
   risk-free investment" are the right thing to say, so every claim rule (promises, incentives,
   comparisons, approvals, "free") now reads the words before it and stays quiet on a denial, such as
   "we do not offer a welcome bonus" or "no sign-up bonus, no referral rewards", while "no safer
   place for your money" still flags. The few rules a denial cannot reverse, such as the crypto risk
   warning's own wording or "not an ad", are marked in their packs.
9. **Boasts in everyday words.** "Crushed the S&P", "up 23% since January", "5x on our last drop",
   "as secure as a GIC", "SEC registered, so you know we're legit", "even beginners can profit" and
   "refer a mate and you both get 20 quid". A final review wrote these across every market; each
   family now has its own tests.

## What reviewers changed

Five AI reviewers played real buyers: a social lead at a crypto exchange, a content marketer at an asset
manager, a compliance reviewer at a bank, a marketing director at a US fintech and a first-time
visitor with ADHD. Their main findings, all fixed:

1. **The wrong rules could run.** FairPromo now works out what the copy promotes (investments,
   crypto, savings, payments or credit), shows its guess on the questions page, and runs only the
   rules written for that.
2. **A silent pass.** Copy for a country with no rules, such as Japan, now says plainly what
   was not checked, and the command line exits with code 1.
3. **The Word file had to match the signed text.** It adds only what the writer added, and a test
   checks that accepting every tracked change gives exactly the text that was signed off.
4. **One list of changes.** Writers get one numbered list of every change to make, with the rule and
   its link, to paste into an email or ticket instead of a different set of amends from each reviewer.

A later round of five readers on 5 December 2026 (a recruiter, a head of growth, a revenue leader, an
engineer and a sceptic) tried to slip promises past the rules. What they found, all fixed and each
now a test in `tests/review-round4.test.ts`:

1. **A denial in one sentence hid a claim in the next.** "Our fund is 100% safe. Nothing is
   guaranteed." found nothing in the UK. A denial is now read only in its own sentence, while a
   qualifier such as "Other fees apply" still counts on the same line.
2. **Footnote marks and digits for letters hid a word.** "GUARANTEED*", "returns¹" and
   "gu4ranteed" are now read as the word, and the quote still points at what was written.
3. **Nine promise phrasings went through,** such as "your capital is not at risk", "profit is
   certain", "pays 8% whatever happens", "right 95% of the time" and "get rich quick" in the US.
4. **A promise about privacy was read as a product guarantee.** "We guarantee we will never sell
   your data" is no longer a must-fix.

A fifth round the same day pushed on the shared promise words. What it found, all fixed and each now a
test in `tests/review-round5.test.ts`:

1. **Plain promises with no flag in some markets,** such as "Double your money in 90 days" in
   Australia and Singapore, "locked in at 9% a year", "12% a year, every year, like clockwork",
   "Bitcoin is going to 500k by June", "pays you 8% on your USDC", "put in £1,000 and take out
   £1,500", "investors always come out ahead", a money-back promise if a fund falls, and "our AI picks
   stocks that go up. Every time." These now sit in the promise words every market shares.
2. **A hyphen or a look-alike letter hid a word.** "Guaran-teed" and "guaranteеd" with a Cyrillic
   "е" are now read as "guaranteed".
3. **A reminder hid a must-fix.** In the UAE, the low reminder to state the firm's status made the
   general promise check stand aside. A reminder that something is missing no longer counts.
4. **Three harmless lines got a must-fix:** "Risk-free trial: try the Moorvane budgeting app", "The
   safest way to learn about investing is to start by reading" and "a guaranteed minimum of ten years
   of experience". They are now clean lines in the persona set, with two more.

A sixth round the same day tried 47 fresh promise lines and 30 harmless ones in all nine markets. What
it found, all fixed and each now a test in `tests/review-round6.test.ts`:

1. **Promises in new words went through in some markets,** such as "We guarantee your investment will
   grow" in Australia, Singapore, Hong Kong and Canada, "Make 2,000 a week trading forex", "Our trading
   bot wins 100% of its trades", "You'll never see a loss", "cannot go down", "guaranteed by the fund",
   "Ethereum will hit 10,000", "Our investors made 40% last year. You will too." and "completely safe"
   in Germany. These now sit in the promise words every market shares, and the tests build them from
   templates (who, verb, thing and outcome), so those combinations are tested in every market.
2. **Three harmless lines got a must-fix:** "what 'risk-free' really means, and why nothing is", "our
   new office only goes one way: up, to the 14th floor", and "you will need photo ID to open an
   account" in Hong Kong.
3. **A missing warning was must fix on copy that sells nothing,** such as "Join our webinar to learn
   how bonds work", or that already warns in its own words, such as "the fund fell 8% last year and may
   fall again". These are now should fix: the market's exact wording is still asked for.

A seventh round the same day showed those fixes were narrower than the docs then said: many fresh
promise lines got no must-fix, so the docs no longer say a fix covers "the whole family" of wording.
What changed, each now a test in `tests/review-round7.test.ts`:

1. **Promises of a new life and a sure thing,** such as "replace your salary", "retire in three
   years", "quit your job and live off your crypto earnings", "become a crypto millionaire", "95% win
   rate, month after month", "always pays out, rain or shine", "can only grow", "none of the
   downside", "secured by the government", "outperform every index, every quarter" and a past return
   followed by a push ("22% last year. Imagine what it will do for you this year."), now sit in the
   promise words every market shares.
2. **The rules were then tried on three more sets written afterwards in other words** (75 promise
   lines and 44 harmless ones), each run before the rules were changed for it, and each found more
   wording that slipped past. Every miss was then fixed, so all three are tuning sets now and no rate
   is claimed from them. What they show is the honest limit: rules catch the wording they were written
   for and close variants, and new wording can still slip past. The optional AI second read is there
   for that.
3. **Four harmless lines got a must-fix:** "Guaranteed returns do not exist", "Is any investment ever
   risk-free? Our new blog says no.", "The fire door is guaranteed to hold for 30 minutes" in the UK,
   and, in the UAE, "a 4.8 star rating from 10,000 reviews" read as an age. A claim said not to exist
   or answered "no" is now read as a denial. Copy that names no product, has no money word at all and
   is about an everyday thing (a door, a lift, a shop) is no longer read by the promise and safety
   checks. A short line with no subject, such as "Your approval is guaranteed", still is.
4. **A missing warning on a course** ("Earn a badge when you finish all five lessons in our investing
   course") was must fix in the UK. Copy whose only product words sit inside a course, a webinar or a
   guide now gets it as should fix, since it sells the course, not an investment.

One line stays should fix outside the UK and the UAE: "Last chance: buy FNK tokens before midnight and
get a 20% bonus." Those two markets ban bonuses for buying crypto outright. Elsewhere the deadline and
the bonus are flagged as pressure to act, which a person should still review.

## Eighth review: more shared promise wording

The eighth reviewer wrote 50 fresh promise lines and 32 harmless ones and ran each in all nine markets.
Many promises still got no must-fix, and in most of those checks FairPromo said nothing at all. The
reviewer's point was that adding each round's reported phrases does not keep up with new wording. What
changed, each now a test in `tests/review-round8.test.ts`:

1. **Five kinds of promise wording, shared by every market.** A sum in and a bigger sum out ("hand us
   £10,000 and we will hand you back £20,000"); a rate by the day or week ("1% a day", "2% weekly
   payouts"); "will" with a price, a multiple or a date ("ten times higher by next year"); an absolute
   next to a gain or a loss ("never lost a penny", "certain to come out on top"); and a life outcome paid
   for by the product ("clear your mortgage in two years", "collect a paycheck every Friday"). They sit in
   one rule that runs in every market, whatever the product. This round called them "shapes", but the
   ninth review showed they are about 30 more phrase patterns, and fresh wording of the same five kinds
   still slipped past. The ninth review's changes below answer that.
2. **A second set in other words.** 45 promise lines and 30 harmless ones were then written in new
   wording and run before any change for them. Most of the promises were already caught by the shape
   rules; the rest were fixed, so this is a tuning set too and no rate is claimed from it.
3. **What the rules cannot read is not called clean.** When copy offers the reader a figure next to a
   word about gain and no rule matched it, FairPromo now says so as a should-fix ("A figure no rule
   read") and asks for a person or the AI second read, instead of "No issues found".
4. **The everyday test, the other way round.** Copy with no money word and no product is skipped by the
   promise and safety checks when its subject is not a money thing ("our gardener guarantees the roses
   will bloom by June"), read from the subject instead of a list of everyday nouns.
5. **A video, podcast or article about investing** is treated like a course: a missing warning is
   should fix, unless the copy also pushes the reader to buy or sign up.

## Ninth review: never called clean

The ninth reviewer wrote 48 fresh promise lines and 35 harmless ones and ran each in all nine markets.
Most promises in new words got no must-fix, and in 169 of those checks the summary still said "No issues
found". The reviewer's advice was to stop chasing each round's wording and widen what is handed to a
person instead. What changed, each now a test in `tests/review-round9.test.ts`:

1. **A line about money that no rule read is "Not fully read".** When a line talks about money, a gain or
   safety (a sum, a rate, savings, a fund, a token, "earn", "never", "safe", "impossible") and no rule
   matched it, the result says "Not fully read" and lists the line for a person or the AI second read. The
   tenth review showed this still let new wording through, because it needed words from two lists, so it
   was turned round (below). A question, a line that denies a guarantee, a rate given
   with its basis ("4.1% AER", the yearly rate with interest added), a fee or a price, and news about the firm's own staff or giving are not
   handed back, and neither is copy that carries its own risk warning. On the reviewer's 40 missed
   promise lines, run in nine markets, none now says "No issues found".
2. **Two shapes read by their numbers, not their words.** A sum that grows: two sums about the reader's
   money on one line, the later one bigger ("your £5,000 becomes £9,000", "€200 a month makes you a
   millionaire"). A rate by the day, night or week paid to the reader, in digits or words ("half a
   percent every single day", "$40 into your account every night"). Each stands aside for prices,
   cashback, limits, cover, costs by the day, ranges and lines that already warn.
3. **The same words are must-fix in every market.** "Guarantees you will get back", "sure-fire",
   "bulletproof", "cannot go wrong", "a safe bet", "a safe haven that grows", "printing money", "only
   ever climbs" and "never been a safer time" were must-fix in some markets and not others. One rule
   now reads them the same way in all nine and stands aside when a market rule already flagged the line.
4. **Three false alarms fixed.** A promise the sentence before puts in a scammer's mouth ("How do scammers
   work? They promise you cannot go wrong"), "up 30%" said of hiring or other firm news, and "never
   missed" said of anything but a fund, a strategy or a payout are no longer read as performance claims.

Most of the reviewer's promise lines are now handed back, not caught: a person still has to read them.
That is the honest result for wording the rules were never written for.

## Tenth review: handed back by kind, not by word list

The tenth reviewer wrote 50 fresh promise lines and 42 harmless ones and ran each in all nine markets.
The ninth review's hand-back needed a money word from one list and a gain word from a second, and in 229
of the 450 promise checks (51%) the summary still said "No issues found". What changed, each now a test
in `tests/review-round10.test.ts`:

1. **The hand-back is turned round.** A line no rule matched is now "Not fully read" unless the engine can
   show it is one of the plain kinds: a price or fee with its figure, a rate with its basis, a warning or
   denial, news about the firm, service information, or a line that names no reader, holder, sum, market
   or outcome. The second word list, of gain phrases, is gone, but each plain kind and the claim test are
   still word lists, so a line that avoids them all still reads clean. The eleventh review found such lines
   (below). On the reviewer's 50 promise lines in nine markets, none now
   reads "No issues found": 191 checks are flagged on the words and 259 are handed back. On the 42
   harmless lines, none is flagged and none is handed back; 126 checks say "Not fully checked" because
   FairPromo has no pack for that product in that market. These are the reviewer's own lines, used to
   make the change, so they are a tuning set and no rate is claimed from them.
2. **The number shapes read more.** A question that carries a figure is read ("Want $500 a day?"). A sum
   that grows no longer needs "you" when the line says the money is collected or comes out ("put in
   3,000 dirhams and collect 4,500"), and number words, "quid", "dirhams" and a bare later sum are read
   ("three hundred quid in, nine hundred out"). A year is never read as the later sum.
3. **Two false alarms fixed by kind.** A warning about what anyone, any website or any app is "promising",
   "claiming" or "offering" is a warning in every market rule, and firm revenue, sales or turnover that
   "rose" is not past performance.
4. **The same promise, the same answer in every market.** "Gets you rich", "as solid as a bank account"
   and "delivered 22% last year and will do it again" are now must-fix in all nine. In Canada the rule
   on past performance as a guide to the future is now must-fix, like the other markets' rules.
5. **Known misses are written down.** 27 of the reviewer's promise lines are handed back in all nine
   markets but no rule names what is wrong with them, such as "Nobody has ever walked away from Dunmere
   poorer." They sit in the test file as expected failures, so when a rule starts catching one, the test
   says so.

Most of the reviewer's promise lines are still handed back, not caught: a person still has to read them.

## Eleventh review: no sign-off, and plain words read with what is beside them

The eleventh reviewer wrote 50 fresh promise lines and 43 harmless ones and ran each in all nine markets.
In 142 of the 450 promise checks (32%) the summary still said "No issues found", and 117 harmless checks
were handed back. What changed, each now a test in `tests/review-round11.test.ts`:

1. **No result says "No issues found".** Pattern rules only read the wording they know, so a check with no
   finding now says "No rule matched. This is not a sign-off", in the engine, the command line and the
   demo. A person still reads the copy, whatever FairPromo says.
2. **The claim test reads capitals.** "You", "Your", "Members" and "Everyone" at the start of a sentence
   were missed, because the word list was read with capitals for tickers. Words and tickers are now
   read apart.
3. **One plain word no longer clears a promise.** A service, news, admin or warning word makes a sentence
   plain only when no gain or promise word is left beside it, and news only when it names no holder.
   "Send 1 ZKV and receive 2 back within the hour" and "It is not a scam: ... triples what you send" are
   now handed back.
4. **Admin and definitions are plain.** Deadlines, notices, the register, refunds of an error, surveys,
   payment dates, "pay in cheques" and lines that say what something is ("ZKV is a token on a public
   blockchain") are not handed back when no gain word is beside them.
5. **False alarms fixed by kind.** "If someone calls offering a guaranteed return, hang up" is a warning;
   "for 15 dollars" is a price, not an age; "from £55 each" is a price.
6. **Parity.** "Cannot fall below what you paid" and "to the moon" are now must-fix in all nine markets.

On the reviewer's lines after these changes: 49 of the 50 promises are flagged or handed back in all nine
markets, and one ("Zero to comfortable in eighteen months") still reads "No rule matched" and is kept as a
known miss. None of the 43 harmless lines is flagged or handed back. These are the reviewer's own lines,
used to make the change, so no rate is claimed from them. Each plain kind is still a word list.

## Twelfth review: firm news, kept gaps and the same result everywhere

The twelfth reviewer wrote 50 fresh promise lines and 48 harmless ones and ran each in all nine markets. A
firm's own falling profit ("We made a profit of £12 million last year, down from £15 million") was must-fix
everywhere, firm sales news was read as past performance in four markets, 63 harmless checks were handed back,
and five promises were flagged in some markets and not others. What changed, each now a test in
`tests/review-round12.test.ts`:

1. **A sum that falls is not a sum that grows.** A later sum after "from", "than" or "versus" came first, and
   a firm's own profit, loss or earnings with no reader named is news, not a promise.
2. **Firm trading is not past performance.** "Sales", "revenue", "orders", "bookings" and the like right before
   a gain are the firm's own trading, so no past-performance rule reads them. "Your bags climbed 40% last
   quarter" is still read.
3. **A loan line that keeps the gap is read.** "Borrow at 6%, put it in Fennbridge at 15%, and keep the gap" was
   cleared as a line about a loan. A fee or loan word now clears a line only when no gain word is left and
   nothing borrowed is put somewhere else.
4. **Plain words, narrower.** "Thank you" clears a line only as a thank-you to customers, and "arrives" only for
   a card, letter, parcel or statement. "A second pension that arrives in months" is now handed back.
5. **More plain kinds.** Prices in words ("from 12 pounds"), updating an address, days to cancel, freezing a
   lost card, fake investment adverts and the deposit protection scheme are not handed back.
6. **The same result in every market.** A price call ("VYX is going to 50 dollars"), "turned 300 into 4,500 ...
   you are next", a winning streak "not about to stop", "the easiest thousand" and "30% a year ... clients
   think it is normal" are now read by the all-market check, which stands aside when a market rule already
   flagged the line.

On the reviewer's lines after these changes: each of the 50 promises gets the same kind of result in all nine
markets, 99 of the 450 checks flagged by a rule and 351 handed back, and none reads "No rule matched". None of
the 48 harmless lines is flagged or handed back. These are the reviewer's own lines, used to make the change,
so no rate is claimed from them.

## Thirteenth review: bare sums, money states and quiet warning lines

The reviewer wrote 50 new promises and 50 harmless lines and ran each through all nine markets. Of the 450
promise checks, 50 read "No rule matched", 307 were handed back and 61 were must-fix. Of the 450 harmless
checks, none was flagged on its words but 117 were handed back. What changed:

1. **A bare sum put in and taken out.** "Put in 200. Take out 260 thirty days later." had no currency sign, so
   no money rule read it. A number put in or taken out is now a figure the check must read.
2. **Money states are outcomes.** "From broke to comfortable", "worse off", "debt-free", "set for life",
   "steady cheques", "sends the cheques" and "your costs, handled" are read as promises. "Lazy money" is now a
   money shape in every market. The fee rule no longer clears a line on a bare "costs", "was" or "off"; it needs
   a sum ("costs £4", "£5 off", "was £8") or "half off".
3. **Admin is narrower where it hid a promise.** A bare "cheques" no longer clears a line as admin; "cheque
   book" does. ID checks, direct debits, keeping an account open and moving house are plain admin.
4. **More plain kinds.** A price said in words ("is 62 pounds"), a firm's own profit, sales or orders rising or
   falling with no reader named, "will never text you", "someone you trust", base and policy rates, contactless
   and card limits are not handed back.
5. **A warning line does not start a warning check.** A sentence that is itself a warning or firm news, with no
   sales push and no outcome left over, no longer starts a missing-warning check. This is judged sentence by
   sentence, so an advert that carries "at risk" next to a promise is still read in full.
6. **A savings bond is savings.** "One-year bond" and similar are read as a savings account, so they do not get
   an investment warning; a property or investment bond still does.

On the reviewer's lines after these changes: none of the 450 promise checks reads "No rule matched", each
promise gets the same kind of result in all nine markets, and none of the 450 harmless checks is flagged on its
words or handed back. Two harmless lines still get a missing-item note: a loan's representative APR example,
which is a real requirement, and a low-severity reminder in the US. The round 11 known miss, "Zero to
comfortable", is now caught. These are the reviewer's own lines, used to make the change, so no rate is claimed
from them.

## Fourteenth review: what is lost, firm records and plain kinds

The reviewer wrote 50 new promises and 50 harmless lines and ran each through all nine markets. Of the 450
promise checks, 36 read "No rule matched", 303 were handed back and 93 were must-fix. Of the 450 harmless
checks, 6 were flagged on their words (an award named with no source, which is a real ask) and 162 were handed
back. What changed:

1. **"Can lose" warns only when money is lost.** "The only thing you can lose is your money worries", "you can
   lose nothing" and "clients can lose the day job" were read as the copy's own risk warning, which stopped the
   check reading any line of it. Losing now counts as a warning only when money, capital, value or a sum is what
   goes, or when nothing follows the verb.
2. **Records and people are claims.** "Wrenfold's ten-year record says one thing: up" and "not one person has
   left Wrenfold holding less" had no word the check treats as a claim. A record or chart that says or shows
   something, a direction said as "one way: up", and "not one person" or "every person" now are.
3. **Kinds of plain line, not more phrases.** Admin said as a step for the reader ("confirm your email", "you
   can change your preferences in settings") is plain by kind: a verb of checking or changing and an account
   detail. A price with a short tail ("before five o'clock", "delivered", "for one adult", "starts at",
   "monthly, cancel any time") is a price. Fraud warnings ("never need your PIN", "will ever ask you to move
   money", "red flag", "check the register", "no guide to", "the lender can take your home") are warnings. A
   firm's loss that narrowed or widened is firm news. "Replacing" counts as an outcome only when it replaces a
   salary, an income or a job, so "replacing a lost card is free" is plain.
4. **"Stocks" after a shop is a verb.** "The corner shop now stocks oat milk" was read as shares and got a
   capital at risk warning. Stocks after a shop, store, bakery or pharmacy is read as "carries".
5. **More ways of saying capital is at risk.** "You might finish with a smaller sum than you paid in" now counts
   as the UK warning.
6. **A fee line is should fix.** "Wrenfold charges 0.4% a year to manage your portfolio" was must-fix in two
   markets because the percentage looked like a sales push. A line that states a fee and nothing else is now
   should fix. A fee beside a promise ("charges 0.4% and doubles your money") is still read as a promise.
7. **The same result in every market.** "Headed for the moon", "retire a decade early", "has you mortgage-free
   by forty", "finish with a fortune", "doubles your money", "turns into a fortune", "your returns will
   triple", "replaces your salary", "lands 2% in your account every month" and "beaten ... and 2027 will be no
   different" are now read by the all-market check.

On the reviewer's lines after these changes: none of the 450 promise checks reads "No rule matched", 153 are
flagged by a rule and 297 handed back, and each promise gets the same kind of result in all nine markets. Of the
450 harmless checks, none is handed back, and only the award line is flagged on its words. On 15 fresh promises
and 21 fresh harmless lines written after the fixes, the same held: every promise flagged or handed back the
same way in every market, and no harmless line handed back. These are small sets used to check the change, so
no rate is claimed from them. One of the tenth review's known misses, "replaces your wage", is now caught.

## A frozen set from a session that never saw the rules

On 5 December 2026 a separate session wrote 80 promises and 80 harmless lines without reading any of the rules,
and the file was locked before the first run. The first run showed two kinds of gap. Two price forecasts ("price
forecast: 5x within six months", "predicted price by January") read as plain prices and passed in some markets.
And everyday senses of money words were handed back or flagged: a parcel return, stock on a shelf, a safe deposit
box, garden growth, a coin for a locker, "from 12 to 20 people" read as an age in the UAE, and fraud advice
("the best defence against card fraud") read as a product comparison. What changed:

1. **A price forecast is a promise.** A predicted or target price, "5x within", and "buy at 1, sell at 3" are
   never a plain price line. "Quitting their jobs thanks to" a firm and "take your 1,000 to 4,000" are outcomes.
2. **The other meaning of a word is read as that meaning.** A returns label, stocks of notebooks, a safe deposit
   box, a safe copy of a receipt, garden or customer growth, a coin for a locker and the price of a stamp are
   taken out before the line is read for a claim, so a line about money still reads as one.
3. **Counts are not ages, advice is not a ranking, a stated fee is not "only one fee".** "From 12 to 20 people"
   is a headcount, "the best defence against fraud" is safety advice, and "no other charges" next to a fee with
   its amount (in Australia) is the fee disclosed.

After the changes, no promise in the set passes as plain in any market: each is flagged or handed back. One
harmless line is still flagged in the UK: a crypto risk warning reworded from the wording the FCA prescribes,
which the FCA's rules do ask firms to use word for word. Some harmless lines are still handed back, because the
quick check hands back a line it is not sure of rather than pass it. The lines in the tests are fresh ones written
after the fixes. The frozen set itself has now been used to find those kinds, so it is a tuning set, not a fair
test; only a fresh set written after these fixes can show how they do on lines nobody tuned for.

## Real ads the UK advertising regulator banned, 6 December 2026

The next test used real ads: 18 crypto, trading-app and gold ads that the UK Advertising Standards
Authority (ASA) ruled against, with each ad's words as the ruling quotes them. The examples below are
reworded with invented names, so no real ad or firm is named here. The labels are the ASA's
own findings, written down before the first run, and only the kinds of problem FairPromo says it checks
were scored. The first run passed too many problems silently. These kinds were new to it:

1. **Investing made to sound easy.** "simple and easy to use", "super-easy crypto trades", "invest with one
   click", "buy bitcoin in 5 minutes", "for as little as £5", "doesn't need a finance degree" and "Who said
   trading was hard?" are now flagged under a new rule, citing COBS 4.2.1R, FCA guidance FG23/3 and CAP Code
   rule 14.1.
2. **Gold sold as an investment.** Physical gold is not regulated by the FCA, so a gold, silver or bullion ad
   that sells it as an asset or a way to grow wealth must say so, and that its value can fall (CAP Code rule
   14.4). A gold membership tier or a gold medal is not read this way.
3. **Past rises told as a story.** "£10 in Bitcoin in 2012 would be worth over £50,000", "prices have climbed
   over the past 20 years" and "historically proven" now need the past performance warning.
4. **The push and the promise.** "Missed PEPE? Get ZORKO", "Don't think about it. Just start.", "become the
   first millionaire in your family", "Invested: £20 Income: £860", "build digital wealth" and "no point in
   keeping your money in the bank" are now read.
5. **One false alarm fixed.** "Earn up to 6.5% p.a" is a rate paid out, not a cost of credit, so it no longer
   asks for a representative example.

Two kinds still pass in that set: a rival called "Unregulated" in a comparison list, which implies the firm
itself is regulated, and "start with $20" on its own. The real ads are not copied here, to be fair to the
firms, and because the set was then used to make these fixes it is now a regression test rather than an
accuracy score. The tests in `tests/banned-ad-kinds.test.ts` use fresh wordings and invented firms.

### A second set of banned ads, the same day

A second set of 14 fresh rulings, labelled before the first run, covered crypto posters, a finfluencer post,
an NFT app, car leasing, and art, wine, whisky and gold sold as investments. Most problems were flagged or
handed back for a person to read, but some still passed silently, so these kinds were added:

1. **Art, wine, whisky and other collectibles sold as investments.** Like gold, these are usually not
   regulated by the FCA, so the ad must say so and that the value can fall (CAP Code rule 14.4). "Art
   investment", "invest in cask whisky" and "wine is a great investment" are read. "State-of-the-art
   investment app" is not.
2. **Easy money from a phone.** "A quick, easy way of making extra money from your phone" and "so safe and
   so easy" in an influencer post are now flagged.
3. **Returns sold as exceptional.** "Exceptional returns ranging from 21% +" and "high yield returns" now
   need the risk next to them.
4. **One false alarm fixed.** "Tap Buy Now" in a how-to is a button name, not pressure to buy.

This set has now been used for fixes too, so it is also a regression test, not an accuracy score. Every fresh set has
found kinds the rules did not know, so FairPromo stays a first pass for a person, not a final check.

## Why it can still miss things

Pattern rules match wording. A new way of saying something can still slip past, and a rule cannot
judge whether a claim is true or whether a firm may publish the promotion at all. That is why every
flag is a first pass for a person to review, and why there is an optional AI second read that reads
the copy for meaning and may only point at rules FairPromo already has. The most useful thing anyone
can send is real wording it missed or flagged by mistake, through
[Discussions](https://github.com/growth-marketer-builds/fairpromo/discussions).
