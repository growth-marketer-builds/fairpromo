/**
 * Is a weekly or monthly price a cost of credit? Only when the copy sells borrowing, and the price's own
 * sentence (or the line next to a price that stands alone) is not about a bill, cover, savings or a
 * membership. Word lists alone kept flagging gym and energy prices in copy that said "loans" somewhere else,
 * so this reads the copy sentence by sentence. Added after the fifth recheck on 6 December 2026.
 */

const PRICE = /(?:£|GBP\s?)\d[\d,]*(?:\.\d{2})?\s*(?:a|per|each|every|\/)\s*(?:month|week|mo|wk)\b/gi;

/** What an everyday price is for. A price in a sentence like this is not a cost of credit. */
const EVERYDAY = new RegExp(
  String.raw`\b(?:cover(?:s|ed)?|insurance|insured|protection|membership|members|subscri\w*|salary|broadband|gym|streaming|rent|` +
    String.raw`savers?|saving\w*|ISAs?|pensions?|bills?|tariff|energy|gas|electricity|water|SIM|mobile|phone\s+plans?|licen[cs]e|` +
    String.raw`donat\w*|give|sponsor\w*|meal\s+kits?|budget\w*|magazines?|newsletters?|apps?|rescue|breakdown|lounge|` +
    String.raw`(?:current|bank|packaged|premium|premier|savings)\s+accounts?|premium\s+(?:is|plan|tier)|` +
    String.raw`help\s+to\s+save|put\s+(?:in|away)|pay\s+in(?=\s+(?:£|GBP|up\s+to|just|only|as\s+little|from|regular|monthly|each|whatever))|save(?=\s+(?:just\s+|only\s+|up\s+to\s+)?(?:£|GBP|\d)))\b`,
  'i',
);

/** Words that sell borrowing wherever they sit in the copy. */
const SELLS_CREDIT = [
  /\b(?:PCP|(?<!\d\s?)HP)\b/,
  /\b(?:personal\s+contract\s+purchase|hire\s+purchase|(?:on|interest[- ]free|0\s?%)\s+credit)\b/i,
  /\b(?:APR|representative\s+example|credit\s+(?:provided|agreement|broker|facility|is\s+subject|subject)|subject\s+to\s+status|buy\s+now,?\s+pay\s+later|BNPL|pay\s+in\s+(?:3|4|three|four)\b|pay\s+later|pay\s+nothing\s+(?:today|now|until|for)|catalogue\s+(?:account|credit)|instal?lments?|customer\s+deposit)\b/i,
  /\b(?:(?:on|with|car|vehicle|motor|retail|interest[- ]free|easy|flexible|instant)\s+finance|0\s?%\s+(?:APR\s+)?finance|finance\s+(?:available|options?|deals?|plans?|offers?|(?:is\s+)?subject|provided|agreement|example))\b/i,
  // A lender's name: "Vauxhall Finance", "Marlow Credit". Not a credit union or a benefit.
  /\b(?<!\b(?:Universal|Pension|Tax|Working|Child)\s)[A-Z][\w&'’-]+\s+(?:Finance|Financial\s+Services|Credit)\b(?!\s+(?:Union|Tracker|News))/,
];

/** Borrowing words that count only in the price's own sentence, or just before a price that stands alone. */
const NEAR_CREDIT =
  /\b(?:loans?|borrow\w*|lend\w*|repay\w*|financ(?:e|ed|ing)|credit\s+cards?|spread(?:ing)?\s+the\s+cost|monthly\s+(?:re)?payments?\s+of|pay\s+monthly\s+(?:for|on|with))\b/i;

/** A borrowing word after these is not borrowing on offer: "we also offer loans", "behind on repayments". */
const NOT_OFFERED =
  /\b(?:(?:also|behind\s+on|struggling\s+with|track(?:ing)?|covers?|not\s+(?:a|available)|if\s+you\s+(?:only\s+)?have)(?:\s+[\w,'’]+){0,5}|no)\s+$/i;

const offered = (re: RegExp, s: string) => {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  for (const m of s.matchAll(g)) if (!NOT_OFFERED.test(s.slice(0, m.index))) return true;
  return false;
};

interface Sentence {
  line: number;
  start: number;
  text: string;
}

function sentencesOf(lines: string[]): Sentence[] {
  const out: Sentence[] = [];
  lines.forEach((l, line) => {
    // Split at a full stop followed by a space, never inside "£4.99".
    let start = 0;
    for (const m of l.matchAll(/[.!?]+(?=\s+|$)/g)) {
      const end = m.index! + m[0].length;
      if (l.slice(start, end).trim()) out.push({ line, start, text: l.slice(start, end) });
      start = end;
    }
    if (l.slice(start).trim()) out.push({ line, start, text: l.slice(start) });
  });
  return out;
}

/** A price with little else in its sentence: "From £199 a month.", "£289 per month", "Premium is £3.99 a month." */
const standsAlone = (s: string) =>
  s
    .replace(PRICE, ' ')
    .replace(/\b(?:from|only|just|then|for|at|is|pay|per|a|an|the|over|fixed|\d+|months?|weeks?|years?)\b/gi, ' ')
    .split(/[^A-Za-z]+/)
    .filter(Boolean).length <= 2;

export interface PriceHit {
  line: number;
  start: number;
  end: number;
  match: string;
}

/** The first weekly or monthly price that is a cost of credit, or null. */
export function creditPrice(lines: string[]): PriceHit | null {
  const all = sentencesOf(lines);
  const copy = lines.join('\n');
  const sellsCredit = SELLS_CREDIT.some((re) => offered(re, copy));
  for (let i = 0; i < all.length; i++) {
    const s = all[i]!;
    PRICE.lastIndex = 0;
    const m = PRICE.exec(s.text);
    if (!m) continue;
    if (EVERYDAY.test(s.text)) continue;
    const alone = standsAlone(s.text);
    const prev = all[i - 1]?.text ?? '';
    const next = all[i + 1]?.text ?? '';
    if (alone && (EVERYDAY.test(prev) || EVERYDAY.test(next))) continue;
    const credit =
      sellsCredit || SELLS_CREDIT.some((re) => offered(re, s.text)) || offered(NEAR_CREDIT, s.text) || (alone && offered(NEAR_CREDIT, prev));
    if (!credit) continue;
    const start = s.start + m.index;
    return { line: s.line, start, end: start + m[0].length, match: m[0] };
  }
  return null;
}
