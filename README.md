# PromoProof

See what compliance would likely flag in your financial marketing copy, before you send it.

**[Try the live demo](https://growth-marketer-builds.github.io/promoproof/)**. No sign-up, and nothing you paste leaves your browser unless you turn on the optional AI second read.

![The PromoProof front page cycling through a LinkedIn post, a newsletter, a video script, a blog for funds and banks, a token press release and a bank web page, each marked up with numbered problems, including dashed lines where a warning is missing. Beside it, the list of rules it checks lights up the ones each example was checked against](docs/images/showcase.gif)

**Rules it checks:** FCA (UK, in depth) · FCA consumer credit (UK) · SEC and FINRA (US) · Regulation Z (US loans) · MiCA (EU) · ASIC (Australia) · MAS
(Singapore) · SFC (Hong Kong) · CIRO and CSA (Canada) · CMA (Saudi Arabia) · VARA, DFSA and FSRA
(UAE) · AI claims (every market). [See every rule and its source](#what-it-checks).

- **The UK in depth, starter rules for eight more markets:** 27 UK rules for investments and crypto and 18 for loans, cards and buy now pay later, and 5 to 11 rules each for the US (investments and loans), the EU, Canada, Singapore, Hong Kong, Australia, the UAE and Saudi Arabia, plus AI claims in every market. Each flag links to the official text and the date it was checked, and the page says plainly what it could not check.
- **Fixes, not just flags:** add a missing warning or swap in the right wording with one click, then export a Word file with tracked changes for legal and keep a record of who signed off.
- **Tested in the open:** its first run caught 25 of 30 planted problems, with 3 false alarms. Fresh copy from three marketers who never saw the rules found 5 more misses, now fixed. It now catches all 125 problems in its own 51 test documents, but the same person wrote those and the rules, so read that number with care. [Every run, miss and fix](docs/results.md) is published.

It never says copy is "compliant". It says "no issues found by PromoProof", because the final call is
always a human's. It is free to use at work under the [PolyForm Shield licence](LICENSE), which only
rules out selling a competing product.

**What this is, and what it isn't.** A fast first pass that catches the common reasons copy gets
struck, before it reaches your compliance team. It is not a full compliance review and it will miss
things. For credit it checks UK loans, cards, car finance, buy now pay later and short-term loans, and US
loan ads. For loans secured on a home it only checks that the copy says so. It does not yet check the
other mortgage rules, US credit card ads or US state lending laws, and the page says so when copy
looks like one of those. If it misses something it should catch, or flags something it shouldn't, please
[say so in Discussions](https://github.com/growth-marketer-builds/promoproof/discussions) with the wording.

## The problem

- The UK Financial Conduct Authority (FCA) says 19,766 financial promotions were amended or
  withdrawn in 2024 after it stepped in, a 97.5% increase on 2023.
  ([FCA press release, February 2025](https://www.fca.org.uk/news/press-releases/fca-steps-action-against-misleading-financial-adverts))
- In vendor research by Saifr, which sells compliance software, more than half of the US financial
  marketing and compliance leaders asked said a single piece of content takes their team four to
  five days to get approved.
  ([FinTech Global, June 2026](https://fintech.global/2026/06/25/why-compliance-teams-are-losing-the-content-race/))

Most of what gets bounced is the same handful of issues: a promise that sounds like a guarantee, a
missing risk warning, a past return with no warning beside it. Writers can fix those themselves if
they see them first, which leaves compliance free for the hard calls.

## How it spreads

1. **Who starts:** one marketer, on their own, because it is free, private and needs no sign-up or IT approval.
2. **How it spreads:** they send compliance the Word file with tracked changes and sources, and
   compliance asks the rest of the team to run copy through it first.
3. **The number that matters:** rounds of review per piece. The first target is one round fewer on
   average across a team's first ten pieces. More in [next steps](docs/next-steps.md).

## Try it

It takes about two minutes, on a phone or a laptop. There is **nothing to install and no account**.

1. **Open the [live demo](https://growth-marketer-builds.github.io/promoproof/).** Paste your copy, or
   pick one of the examples to see a finished check first.
2. **Answer three quick questions:** what it is (an email, a social post, a web page), who will read it,
   and **which countries** it will run in.
3. **Press Check my copy.** Each problem is marked in your text, worst first, with why it matters and a
   link to the rule. Most have a **one-click fix**. When you are done, press **Download edits for Word**
   to send your compliance team a file with tracked changes.

Everything runs in your browser. **Nothing you paste or upload leaves the page**, unless you choose the optional AI second read with your own key.

To run it on your own machine:

```sh
npm ci
npm run demo
```

Then open http://localhost:4173.

## Who it is for

Marketing, content, social and PR teams who want fewer rounds with compliance, at:

- hedge funds, asset managers and wealth managers
- banks, brokers and trading apps
- crypto exchanges, token issuers and stablecoin firms
- payments firms and fintechs
- the PR, content and social agencies that write for them

And the compliance and legal reviewers who want issues pre-flagged with citations and a clean record of
who approved what.

## Made to be easy

The demo is four steps: your copy, three quick questions, fix what was found, sign-off. Each screen asks for
one thing. Problems are listed in the order to fix them, one open at a time with the fix first and the rule one click away, marked in the copy with a shape as well as a
colour (Must fix, Should fix, Check). A missing warning shows as a dashed line in the copy, at the spot where it belongs. Most can be fixed with one click: "Add it for me" puts in
the missing warning and "Swap it in for me" replaces the wording. Every fix is re-checked as you go,
with a progress count. A "Larger text" button gives bigger text and more space between lines, letters and words.
The page uses Lexend, a typeface designed and tested to make reading easier, with plain zeros and wide, open letters, and Newsreader for headlines.
Each problem leads with what to do in everyday words, then the exact words flagged; the formal rule and its source sit one click away.
It works with a keyboard, has labels and live updates for screen readers, and is checked with axe on desktop and phone, on the paper page and the optional dark page. It has not yet been tested by screen reader users.

![PromoProof on a crypto LinkedIn post: four things to fix, each marked in the copy, with what is wrong, how to fix it and the exact text to add](docs/images/demo-findings.png)

## What it checks

It reads any marketing copy you can paste: social and influencer posts, emails and newsletters, text
and app messages, ads, web pages, blog posts, press releases, video and podcast scripts, webinar and
event invites, decks and factsheets, and FAQs. You tell PromoProof what it is, the audience (retail,
professional or institutional), where it will run, where it must not reach and the channels. It runs
the rule packs for those places.

![The front page switching between a video script and a web page, each marked up, then picking an example press release, seeing three things to fix, and adding each one with a click until it reads All 3 fixed, ready for review](docs/images/demo.gif)

| Pack | Covers | Rules | Status |
| --- | --- | --- | --- |
| [`uk-fca`](packs/uk-fca.yaml) | FCA Handbook COBS 4 (fair, clear and not misleading; comparisons; tax; past and future performance; cryptoassets and other high-risk investments), COBS 22.6 (no crypto derivatives for retail) and FCA guidance FG24/1 on social media and influencers | 27 | Ready |
| [`uk-fca-credit`](packs/uk-fca-credit.yaml) | FCA Handbook CONC 3 for consumer credit: credit "regardless of status" (guaranteed, pre-approved, no credit checks), the representative example and representative APR, writing the APR as "%APR", the high-cost short-term credit warning, lower monthly repayments, buy now pay later risks, promotional rates, the security a loan needs, claims of FCA approval, "no fees" and "free" claims that don't hold, worry-free and debt-free promises, comparisons with other lenders, and saying a loan is secured on a home | 18 | Ready |
| [`us-credit`](packs/us-credit.yaml) | Regulation Z (12 CFR 1026.24) for loan ads: trigger terms such as a monthly payment, number of payments or down payment that need the full terms, rates stated as an "annual percentage rate", only terms actually offered, approval for everyone and "no fees" claims that don't hold. Not credit cards, mortgages or state laws | 6 | Ready |
| [`us-sec`](packs/us-sec.yaml) | SEC Marketing Rule (17 CFR 275.206(4)-1) and Investment Advisers Act section 208(a): misleading claims, risks, one-, five- and ten-year performance, gross and hypothetical performance, cherry-picked advice, testimonials, claims of government approval | 8 | Ready |
| [`us-finra`](packs/us-finra.yaml) | FINRA Rule 2210: promissory and exaggerated claims, predictions, tax-free claims, comparisons, testimonials, references to FINRA, member name | 8 | Ready |
| [`eu-mica`](packs/eu-mica.yaml) | EU Markets in Crypto-Assets Regulation (MiCA): misleading advantages, risk warnings, the set statement and white paper details for token offers and listings, interest on stablecoins, e-money token redemption, labelling influencer posts | 7 | Ready |
| [`ca-ciro`](packs/ca-ciro.yaml) | Canada: CIRO Mutual Fund Dealer Rules (promises, safety claims, unlabelled forecasts), NI 81-102 fund performance and the warning every mutual fund ad must carry, and CSA staff notices on crypto trading platforms (claims of approval, unbalanced claims, the stablecoin statement) | 10 | Ready |
| [`sg-mas`](packs/sg-mas.yaml) | Singapore: MAS guidelines on crypto (no public marketing, playing down risk, incentives) and the advertising rules for capital markets products (the "not reviewed by MAS" statement, guarantees, past performance) | 6 | Ready |
| [`hk-sfc`](packs/hk-sfc.yaml) | Hong Kong: SFC Advertising Guidelines for funds (no "cannot lose", the risk and past performance warnings, SFC authorisation is not a recommendation) and its rules for virtual asset trading platforms (no ads for a specific coin) | 5 | Ready |
| [`au-asic`](packs/au-asic.yaml) | Australia: ASIC Regulatory Guide 234 ("free", "guaranteed" and "safe", past performance, warnings left to a link, returns after fees, "only one fee", "suits everyone") | 7 | Ready |
| [`uae`](packs/uae.yaml) | UAE: VARA marketing regulations for virtual assets (safety and guarantee claims, urgency, calls to buy, the risk disclaimer, paid posts, incentives) and the DFSA and FSRA rules on financial promotions (firm status, professional-only material, past performance) | 11 | Ready |
| [`saudi-cma`](packs/saudi-cma.yaml) | Saudi Arabia: CMA Capital Market Institutions Regulations and Investment Funds Regulations (licence statement, forecasts, guarantees, past performance and its source, the value may fall, paid promotions) | 7 | Ready |
| [`ai-and-advertising-claims`](packs/ai-and-advertising-claims.yaml) | AI and technology claims, runs for every market: AI forecasts, first or only AI claims, AI money promises, exaggerated capability, and AI claims that need proof. It cites US and UK cases (SEC Marketing Rule, FTC Act and CAP Code) as examples of how regulators treat these claims, not as the law in every market | 5 | Ready |

Every rule names its source, links to it and records the date it was checked against the official
text. A rule that cannot be traced to a source does not build: `npm run build:packs` refuses it.
The first 55 rules were read against the regulators' own pages on 2 December 2026, and the 46 for
the six newer markets on 3 December, and the 24 credit rules on 4 December. A weekly rule watch that flags changes is on the
[next steps](docs/next-steps.md) list.

Findings are grouped into named checks so they can be compared line for line with paid tools:
promissory or exaggerated language, performance claims, comparisons and rankings, testimonials and
endorsements, tax-free or guaranteed income claims, missing disclosures or risk warnings, incentives,
audience and distribution legends, forward-looking statements, AI claims, and prominence.

Each document also gets a readability score (Flesch reading ease) with its longest sentences listed,
as a guide for the FCA Consumer Duty expectation that people can understand what they are sent. It is
a guide, not a rule.

## How it works

![How PromoProof works: 1, your copy goes in as pasted text or a Word, PDF, Markdown, text or HTML file. 2, three questions set the type of copy, audience, countries and channels. 3, only the rules for those countries run. 4, each finding shows the rule, its source, why it matters and how to fix it. From there you download edits for Word with tracked changes, or take it through sign-off by marketing, compliance and legal to a sign-off record as a PDF or spreadsheet.](docs/images/how-it-works.svg)

The rules engine is plain pattern matching against YAML rule packs. It is fast, free, works offline
and gives the same answer every time, which is what a reviewer needs to trust it.

Pattern rules can miss new wording, so there is an **optional AI second read**. It is off unless you
run it, and it uses your own key for Anthropic (Claude), OpenAI or Google (Gemini). The AI reads the
copy for meaning and may only point at rules PromoProof already has, quoting words that are really in
the copy. Anything else it says is dropped. Its findings are marked "AI read" and tell you to check
them, because an AI can be wrong. Your copy goes from your browser to that company and nowhere else,
and your key is not saved.

## Sign-off record

Three stages: marketing, then compliance, then legal. Each decision records the reviewer, role,
decision, time, comments, the audience and distribution settings, the findings at the time, and
optional first and last dates of use. Each entry stores a SHA-256 fingerprint of the exact text
reviewed and of the entry before it, so an edit after approval shows up straight away. The exported
PDF prints the fingerprint of the approved text, so anyone can check a copy against it later.

![An exported sign-off record PDF with marketing, compliance and legal approvals across one day, each with its fingerprint, then what PromoProof flagged and how each one was resolved, then the approved text](docs/images/approval-log.png)

Limits, plainly: the record lives in the browser it was made in, and each reviewer's name is typed
in, not a verified login. It is a working record of who approved what, not a secure audit trail.
Anyone who can edit the browser's storage could rebuild it, so keep the exported PDF with your files.

## Benchmarks

Rules engine only, run on 3 December 2026 over 51 documents written for four of the six personas.
`npm run bench` reproduces it.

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

Please read these with care. The maintainer wrote both the rules and the test documents, and the
rules were tuned after the first run, which caught 25 of 30 with 3 false alarms. The six newest packs
have only a few test documents each. An independent test set would likely score lower.
[docs/results.md](docs/results.md) lists every miss and false alarm.

## Command line

```sh
npm ci && npm run build
node dist/cli.js check examples/crypto-app-retail.txt --country GB
node dist/cli.js check examples/crypto-app-retail.txt --country GB --type social-post --format docx
node dist/cli.js packs
```

It exits with code 1 when it finds anything at `--fail-on` level or above (high by default), so it
can run in a pipeline. Formats: `text`, `json`, `docx` and `github`. For US copy the command line
always adds a low-level reminder to check the FINRA member firm's name is prominent, because a
text match cannot judge prominence. The demo shows it only when you say you are a broker-dealer.

Add `--ai anthropic`, `--ai openai` or `--ai google` for the optional AI second read. It reads your key
from `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` or `GEMINI_API_KEY`.

## In a GitHub workflow

Teams that keep copy in a repository can check it on every pull request. Each finding shows as an
annotation on the exact line, with the rule and its source.

```yaml
- uses: actions/checkout@v4
- uses: growth-marketer-builds/promoproof@v0.1.8
  with:
    files: copy/launch-email.md copy/landing.md
    type: email
    country: GB
```

## Privacy

The demo and the command line run entirely on your machine. There is no server, no account, no
analytics and no tracking. The page's content security policy stops it loading anything from
anywhere else, and lets it connect only to the three AI companies, only when you run the optional
AI second read. The sign-off record is kept in your browser's local storage until you delete it.

## Disclaimer

PromoProof is a pre-check, not legal advice. It can miss issues and can flag lines that are fine. A
qualified compliance or legal professional must review and approve every communication before it is
published. “No issues found by PromoProof” does not mean a communication is compliant. The software is
provided as is, without warranty, under the PolyForm Shield License 1.0.0.

## Licence

Source-available under the [PolyForm Shield License 1.0.0](LICENSE). You can use, change and share it
for free, including at work, for anything except building a product that competes with PromoProof.

Required Notice: Copyright (c) 2026 growth-marketer-builds (https://github.com/growth-marketer-builds)

## Roadmap

1. **Local review of the newer packs** by a compliance professional in each market, with the
   findings published here.
2. **More markets and products:** mortgages and US credit card ads, Canadian investment dealer rules, onshore UAE rules, Saudi crypto rules and Japan.
3. **More formats:** app store listings and event slides.
4. **Re-review only what changed,** so compliance sees just the lines edited since they last looked.
5. **Weekly rule watch** that flags when a regulator changes a rule or guidance note.

The full list, and what was cut, is in [next steps](docs/next-steps.md).

## More about the project

- [Design decisions](docs/design-decisions.md): why it works the way it does
- [Personas](docs/personas.md): who it is for and what they need
- [Results](docs/results.md): every benchmark run, including the misses
- [Next steps](docs/next-steps.md): what is planned and what was cut
- [Contributing](CONTRIBUTING.md): how to add a rule or a test document

## Built with Claude Code

PromoProof was built with [Claude Code](https://claude.com/claude-code). The maintainer chose the
problem, the people it is for, the scope and the bar every rule source has to meet, and reviewed each
change. Claude Code wrote most of the code and first drafts. The commits show the work as it happened.

It was built in a two-day sprint on 2 and 3 December 2026. Every rule's source was opened on the
regulator's own site and its wording checked against the rule. Repeated reviews by AI agents
playing compliance officers, marketers and first-time users found misses that were then fixed,
recorded across thirteen runs in [the results](docs/results.md). No qualified compliance professional has reviewed the
rules yet. That review is the next step, and its findings will be published here.
