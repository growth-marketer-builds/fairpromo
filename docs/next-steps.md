# Next steps

What is planned, in order, and what was cut.

## Validate with real people first

The personas and walkthroughs so far were simulated by the maintainer, and the benchmark documents
were written by the same person who wrote the rules. Before more packs, the plan is to test with the
people it is for:

1. **Five sessions each** with financial content marketers and compliance reviewers, using their own
   anonymised copy. Measure how many of their reviewer's real comments PromoProof flagged first.
2. **An independent benchmark:** published enforcement notices and regulator case studies turned into
   test documents by someone who has not seen the rules, scored the same way as today.
3. **One question after each check:** "Did this save you a round with compliance?" Kept on the
   user's machine and shared only if they choose to.

A rule that real reviewers find noisy gets tuned or cut, and the results get published with the rest.

## How it would spread, and what counts as working

1. **Who starts:** one content marketer in a fintech or crypto team, on their own, because it is
   free, private and needs no sign-up or approval from IT.
2. **How it spreads:** they send compliance the Word file with tracked changes and the approval
   record. Compliance sees cleaner first drafts and the sources behind each flag, and asks the rest
   of the team to run copy through it first. Teams that keep copy in a repository add the GitHub
   Action.
3. **The number that matters:** rounds of review per piece. The first target is one round fewer on
   average across the first ten pieces a team checks, measured by the team from their own
   approval records.

## Planned

1. **More rule packs:** Canada (CIRO and the Canadian Securities Administrators), Asia Pacific
   (Singapore MAS, Hong Kong SFC, Australia ASIC) and the Middle East (Dubai VARA, DFSA, Abu Dhabi
   FSRA, Saudi Capital Market Authority). Each rule is checked against the regulator's own text
   before it ships.
2. **Firm type:** ask whether a US firm is an investment adviser, a broker-dealer or both, so US copy
   is only checked against the rules that apply.
3. **Re-review only what changed:** show compliance and legal the lines that changed since they last
   looked, with earlier findings marked fixed, open or new.
4. **Optional AI review:** off by default, using the user's own key, adding judgment on context, tone
   and implied claims that patterns cannot see. The rules engine stays first and free.
5. **Weekly rule watch:** a scheduled workflow that checks regulators' publication pages and opens an
   issue when a rule or guidance note changes.
6. **Team playbook:** approved wording and dismissed patterns saved for a team and applied on the
   next check, kept on the team's own machine.
7. **Plug-ins:** an MCP server so AI assistants can call PromoProof, and a small local service for
   internal tools. The GitHub Action already exists.

## Cut, and why

- **A hosted version with accounts.** It would mean storing other people's confidential drafts. The
  browser-only design is a feature, not a limit.
- **A "compliant" badge or score.** Only a qualified person can approve a promotion. A score would
  invite people to skip that step.
- **Reading text inside images and video.** Not reliable enough to trust yet. The report says when a
  file contains images so a person checks them.
