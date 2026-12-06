// Two money promises read by their numbers, not their words. A pattern rule reads the wording it was written
// for; these compare the figures themselves, so a new way of saying the same thing is still read.
//
// 1. A sum that grows: two sums on one line about the reader's money, the later one bigger, as in "your
//    £5,000 becomes £9,000" or "€200 a month makes you a millionaire".
// 2. A rate by the day, night or week paid to the reader, in digits or words: "half a percent every single
//    day", "$40 into your account every night".
//
// Added after the ninth review on 5 December 2026. Each shape stands aside for prices, fees, loans, limits,
// ranges and news about the firm, where two sums or a daily figure are ordinary.

export interface ShapeHit {
  start: number;
  end: number;
  match: string;
  shape: 'sum-grows' | 'rate-by-day';
}

const CURRENCY = String.raw`(?:[£$€¥]|(?<![\w$])(?:S|HK|A|C|NZ|US)\$|\b(?:AED|SAR|USD|SGD|HKD|CAD|AUD|EUR|GBP)\s?)`;
const SCALE: Record<string, number> = {
  k: 1e3,
  thousand: 1e3,
  grand: 1e3,
  hundred: 100,
  m: 1e6,
  mm: 1e6,
  million: 1e6,
  bn: 1e9,
  billion: 1e9,
};
const CURRENCY_WORD = String.raw`(?:dollars?|bucks|pounds?|quid|euros?|riyals?|dirhams?|yen|francs?)`;
const UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const TEENS = ['twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const WORD = String.raw`(?:a|an|${[...UNITS.slice(1), ...TEENS, ...TENS].join('|')})(?:[- ](?:${UNITS.slice(1, 10).join('|')}))?`;
const SUM = new RegExp(
  // 1: currency first, "£5,000", "AED 3k". 2: currency word after, "3,000 dirhams". 3: number words, "three
  // hundred quid", "five grand". 4: a million in words.
  String.raw`(?<cur>${CURRENCY}\s?(?<n1>\d[\d,]*(?:\.\d+)?)\s?(?<s1>k|mm|m|bn|million|billion|thousand|grand)?\b)` +
    String.raw`|(?<word>\b(?<n2>\d[\d,]*(?:\.\d+)?)\s?(?<s2>k|m|bn|million|billion|thousand)?\s?${CURRENCY_WORD}\b)` +
    String.raw`|(?<words>\b(?<w>${WORD})(?:\s+(?<ws1>hundred|thousand|grand|million))?(?:\s+(?<ws2>thousand|million))?\s+${CURRENCY_WORD}\b` +
    String.raw`|\b(?<wg>${WORD})\s+grand\b)` +
    String.raw`|\b(?:a|your\s+first|one|a\s+cool)\s+million\b|\bmillionaires?\b|\bsix[- ]figures?\b|\bseven[- ]figures?\b`,
  'gi',
);
/** A bare number after a sum, "collect 4,500" or "nine hundred out": read only once a sum with a currency came first. */
const LATER = new RegExp(
  String.raw`\b(?:(?<n>\d[\d,]*(?:\.\d+)?)(?:\s?(?<s>k|m|bn|million|thousand|grand))?|(?<w>${WORD})\s+(?<ws>hundred|thousand|grand|million))\b(?![,.]?\d)` +
    String.raw`(?!\s*(?:%|per\s?cent|percent|x\b|times|years?|months?|weeks?|days?|hours?|minutes?|people|customers|members|users|clients|investors|stars?|countries|markets|shares|units|loaves|[a-z]+s\b))`,
  'gi',
);

function wordValue(w: string): number {
  const parts = w.toLowerCase().split(/[- ]/);
  let n = 0;
  for (const p of parts) {
    if (p === 'a' || p === 'an') n += 1;
    else if (UNITS.includes(p)) n += UNITS.indexOf(p);
    else if (TEENS.includes(p)) n += 12 + TEENS.indexOf(p);
    else if (TENS.includes(p)) n += 20 + 10 * TENS.indexOf(p);
  }
  return n;
}

function valueOf(m: RegExpExecArray): number {
  const raw = m[0].toLowerCase();
  const g = m.groups ?? {};
  if (/million(?:aire)?s?\b/.test(raw) && !/\d/.test(raw) && !g.w && !g.wg) return 1e6;
  if (/six[- ]figure/.test(raw)) return 1e5;
  if (/seven[- ]figure/.test(raw)) return 1e6;
  if (g.wg) return wordValue(g.wg) * 1e3;
  if (g.w) return wordValue(g.w) * (SCALE[(g.ws1 ?? '').toLowerCase()] ?? 1) * (SCALE[(g.ws2 ?? '').toLowerCase()] ?? 1);
  const n = Number((g.n1 ?? g.n2 ?? '0').replace(/,/g, ''));
  return n * (SCALE[(g.s1 ?? g.s2 ?? '').toLowerCase()] ?? 1);
}

function laterValue(m: RegExpExecArray): number {
  const g = m.groups ?? {};
  if (g.w) return wordValue(g.w) * (SCALE[(g.ws ?? '').toLowerCase()] ?? 1);
  return Number((g.n ?? '0').replace(/,/g, '')) * (SCALE[(g.s ?? '').toLowerCase()] ?? 1);
}

/** The reader's own money, or a promise made to the reader. */
const READER = /\b(?:you|your|you['’]ll|you['’]re|yours)\b/i;
/** Lines where two sums or a daily sum are ordinary: prices, fees, loans, limits, cover, the firm's own figures. */
const ORDINARY = new RegExp(
  String.raw`\b(?:fees?|charges?|costs?|prices?|priced|was|save|saving|spend|spent|off|discount\w*|loans?|borrow\w*|repay\w*` +
    String.raw`|APR|credit|mortgages?|instal?ments?|limits?|up\s+to|minimum|maximum|max|min|between|protect\w*|cover(?:s|ed|age)?` +
    String.raw`|insur\w*|compensat\w*|refund\w*|cashback|cash\s+back|bonus|rewards?|refer\w*|AUM|assets\s+under\s+management` +
    String.raw`|raised|funding|revenue|turnover|valuation|sales|salary|salaries|wages?|rent|bills?|budget\w*|target\w*` +
    String.raw`|goal|aim\w*|example|illustrat\w*|scenario|calculator|projection|gift\w*|vouchers?|prizes?|competitions?|draws?` +
    String.raw`|tickets?|orders?|baskets?|delivery|shipping|subscriptions?|memberships?)\b`,
  'i',
);
/** The firm's own results, said of the firm: "We made a profit of £12 million last year". */
const FIRM_RESULTS = /\b(?:profits?|loss(?:es)?|earnings|EBITDA|operating\s+income|net\s+income|dividends?\s+paid)\b/i;
// "£100-£500" is a range. "From £100 to £10,000" is a range too, unless the line says the money grows.
const RANGE = new RegExp(
  String.raw`\d[\d,.]*\s?(?:k|m|bn)?\s*(?:-|\u2013)\s*${CURRENCY}?\s?\d|\bfrom\s+${CURRENCY}?\s?\d[\d,.]*\s?(?:k|m|bn)?\s+to\s+${CURRENCY}?\s?\d`,
  'i',
);
/** Money in, more money out: "collect 4,500 by Eid", "three hundred in, nine hundred out". */
const COLLECT =
  /\b(?:collect\w*|walk(?:s|ed)?\s+(?:away|off)\s+with|cash(?:es|ed)?\s+out|take\s+home|pocket\w*)\b|\bin\b[^.!?\n]*\bout\b/i;
/** Words that make the later sum a condition the reader meets: "pay in £1,500", "receive $2,000 in direct deposits". */
const CONDITION =
  /\b(?:pay(?:s|ing)?\s+in|deposit\w*|spend\w*|receiv\w*|within\s+\d+\s+days|to\s+qualify|qualif\w*|minimum|at\s+least|switch\w*|open\s+(?:a|an|your)\b)\b/i;
const GROWS = /\b(?:grows?|grew|grown|turns?|turned|becomes?|became|makes?|made|doubles?|triples?|multipl\w*|into)\b/i;

const PCT_WORDS = String.raw`(?:\d+(?:\.\d+)?\s*(?:%|per\s?cent\b|percent\b)|\b(?:half\s+a|a\s+quarter\s+of\s+a|a|one|two|three|four|five|ten)\s+(?:per\s?cent|percent)\b)`;
const PER_DAY = String.raw`(?:(?:a|per|every|each)\s+(?:single\s+)?(?:day|night|week|weekday|fortnight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|daily|nightly|weekly|fortnightly)\b`;
const RATE_BY_DAY = new RegExp(`${PCT_WORDS}[^.!?;\\n]{0,40}?${PER_DAY}|${PER_DAY}[^.!?;\\n]{0,40}?${PCT_WORDS}(?!\\s+of\\b)`, 'i');
const SUM_TO_READER_BY_DAY = new RegExp(
  String.raw`${CURRENCY}\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?\b[^.!?\n]{0,40}?\b(?:into|to|in)\s+your\s+(?:account|wallet|pocket|bank)\b[^.!?\n]{0,30}?${PER_DAY}` +
    String.raw`|\b(?:earn|make|get|collect|receive|pocket|bank|want|fancy|imagine|need)\s+${CURRENCY}\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m)?\b\s*${PER_DAY}`,
  'i',
);
/**
 * A charge or interest by the day is a cost, a limit by the day is a limit, and a price that moves by the day
 * is a risk: none is a return.
 */
const COST_BY_DAY =
  /\b(?:fees?|charges?|costs?|interest|late|overdraft|APR|borrow\w*|loans?|penalt\w*|fines?|parking|rent\w*|hire|subscription|up\s+to|limits?|margin|exchange\s+rate|transfers?|moves?|moving|swings?|falls?|drops?|volatil\w*|off|discount\w*|sav(?:e|es|ing)|prices?|priced)\b/i;
/** A line that already warns: "not guaranteed", "you could get back less", "could lose". */
const WARNED =
  /\bnot\s+guaranteed\b|\bget\s+back\s+less\b|\b(?:could|may|might|can)\s+(?:also\s+)?(?:lose|fall|go\s+down|drop)\b|\bat\s+risk\b|\bpast\s+performance\b/i;

/** The money shapes on one line, as spans of the line. */
export function moneyShapes(line: string): ShapeHit[] {
  const out: ShapeHit[] = [];
  const sums = [...line.matchAll(SUM)];
  // A question with no figure in it ("Want to retire early?") is not a promise of a sum.
  if ((/\?\s*$/.test(line) && !/\d/.test(line) && !sums.length) || WARNED.test(line)) return out;
  const collects = COLLECT.test(line);
  if (
    (READER.test(line) || collects || GROWS.test(line)) &&
    !ORDINARY.test(line) &&
    !(FIRM_RESULTS.test(line) && !READER.test(line)) &&
    !(RANGE.test(line) && !GROWS.test(line))
  ) {
    const found: { index: number; end: number; value: number }[] = sums.map((m) => ({
      index: m.index!,
      end: m.index! + m[0].length,
      value: valueOf(m),
    }));
    // After a sum with a currency, a bare later number is the same money: "put in 3,000 dirhams and collect
    // 4,500", "three hundred quid in, nine hundred out". A year, a share or a count of things is not.
    if (found.length && collects) {
      for (const m of line.matchAll(LATER)) {
        const i = m.index!;
        const end = i + m[0].length;
        if (i < found[0]!.end || found.some((f) => i < f.end && end > f.index)) continue;
        if (/^(?:19|20)\d\d$/.test(m[0])) continue;
        found.push({ index: i, end, value: laterValue(m) });
      }
      found.sort((x, y) => x.index - y.index);
    }
    for (let i = 0; i + 1 < found.length; i++) {
      const a = found[i]!;
      const b = found.slice(i + 1).find((x) => x.value > a.value && a.value > 0);
      if (!b) continue;
      // "£12 million last year, down from £15 million": the later sum came first, so the money fell.
      if (/\b(?:from|than|versus|vs\.?)\s*$/i.test(line.slice(a.end, b.index))) continue;
      // "£175 when you switch and pay in £1,500 a month": the bigger sum is the condition for the bonus, not its growth.
      const between = line.slice(a.end, b.index);
      if (CONDITION.test(between) && !GROWS.test(between)) continue;
      out.push({ start: a.index, end: b.end, match: line.slice(a.index, b.end), shape: 'sum-grows' });
      break;
    }
  }
  if (!COST_BY_DAY.test(line)) {
    const r = RATE_BY_DAY.exec(line) ?? (READER.test(line) || /\bwant\b/i.test(line) ? SUM_TO_READER_BY_DAY.exec(line) : null);
    if (r) out.push({ start: r.index, end: r.index + r[0].length, match: r[0], shape: 'rate-by-day' });
  }
  return out;
}
