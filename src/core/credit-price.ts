/**
 * Is a weekly or monthly price a cost of credit? Only when the copy sells borrowing, and the price's own
 * sentence (or the line next to a price that stands alone) is not about a bill, cover, savings or a
 * membership. Word lists alone kept flagging gym and energy prices in copy that said "loans" somewhere else,
 * so this reads the copy sentence by sentence. Added after the fifth recheck on 6 December 2026.
 *
 * Three answers, not two: a price that is clearly credit is flagged, one that is clearly a bill is left alone,
 * and one where the copy mixes both (a gym price in copy that also sells car finance) is handed back for a
 * person to read, rather than guessed. Added after the sixth recheck.
 */

const PRICE = /(?:£|GBP\s?)\d[\d,]*(?:\.\d{2})?\s*(?:(?:a|per|each|every|\/)\s*(?:month|week|mo|wk|mth)|p\/?m|p\/?w)\b/gi;

/** What an everyday price is for. A price in a sentence like this is not a cost of credit. */
const EVERYDAY = new RegExp(
  String.raw`\b(?:cover(?:s|ed)?|insurance|insured|protection|membership|members|subscri\w*|salary|broadband|gym|streaming|rent|` +
    String.raw`savers?|saving\w*|ISAs?|pensions?|bills?|tariff|(?:gas\s+and\s+)?electricity|energy\s+(?:bills?|tariffs?|supplier)|(?:gas|water|energy)\s+bills?|SIM|mobile|phone\s+plans?|licen[cs]e|` +
    String.raw`donat\w*|give|sponsor\w*|fitness|classes|club|meal\s+kits?|budget\w*|magazines?|newsletters?|apps?|rescue|breakdown|lounge|` +
    String.raw`(?:current|bank|packaged|premium|premier|savings)\s+accounts?|premium\s+(?:is|plan|tier)|accounts?\s+(?:costs?|fees?)|` +
    String.raw`help\s+to\s+save|put\s+(?:in|away)|pay\s+in(?=\s+(?:£|GBP|up\s+to|just|only|as\s+little|from|regular|monthly|each|whatever))|save(?=\s+(?:just\s+|only\s+|up\s+to\s+)?(?:£|GBP|\d)))\b`,
  'i',
);

/** Words that sell borrowing wherever they sit in the copy. */
const SELLS_CREDIT = [
  /\bPCP\b|\b(?:on|with|by|via)\s+HP\b|\bHP\s+(?:finance|agreement|deal|terms|available|from|over|or\s+PCP)\b/,
  /\b(?:personal\s+contract\s+purchase|hire\s+purchase|(?:on|interest[- ]free|0\s?%)\s+credit)\b/i,
  /\b(?:APR|representative\s+example|credit\s+(?:provided|agreement|broker|facility|is\s+subject|subject)|subject\s+to\s+status|buy\s+now,?\s+pay\s+later|BNPL|pay\s+in\s+(?:3|4|three|four)\b|pay\s+later|pay\s+nothing\s+(?:today|now|until|for)|catalogue\s+(?:account|credit)|instal?lments?|customer\s+deposit)\b/i,
  /\b(?:(?:on|with|car|vehicle|motor|retail|interest[- ]free|easy|flexible|instant)\s+finance|0\s?%\s+(?:APR\s+)?finance|finance\s+(?:available|options?|deals?|plans?|offers?|(?:is\s+)?subject|provided|agreement|example))\b/i,
  // A lender's name: "Vauxhall Finance", "Marlow Credit". Not a credit union or a benefit.
  /\b(?!(?:Universal|Pension|Tax|Working|Child|Bill|Account|Energy)\b)[A-Z][\w&'’-]+\s+(?:Finance|Credit)\b(?!\s+(?:Union|Tracker|News|Score|Report|Check|Rating|File|accepted))/,
];

/** Borrowing words that count only in the price's own sentence, or just before a price that stands alone. */
const NEAR_CREDIT =
  /\b(?:loans?|borrow\w*|lend\w*|repay\w*|financ(?:e|ed|ing)|credit\s+cards?|spread(?:ing)?\s+the\s+cost|monthly\s+(?:re)?payments?\s+of|pay\s+monthly\s+(?:for|on|with))\b/i;

/** A borrowing word after these is not borrowing on offer: "we also offer loans", "behind on repayments". */
const NOT_OFFERED =
  /\b(?:(?:also|behind\s+on|struggling\s+with|track(?:ing)?|covers?|not\s+(?:a|available)|if\s+you\s+(?:only\s+)?have)(?:\s+[\w,'’]+){0,5}|no)\s+$/i;

// In the price's own sentence "also" is the offer itself: "Now also available on finance from £99 a month".
const NOT_OFFERED_OWN =
  /\b(?:(?:behind\s+on|struggling\s+with|track(?:ing)?|covers?|not\s+(?:a|available)|if\s+you\s+(?:only\s+)?have)(?:\s+[\w,'’]+){0,5}|no)\s+$/i;

const offered = (re: RegExp, s: string, own = false) => {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  for (const m of s.matchAll(g)) if (!(own ? NOT_OFFERED_OWN : NOT_OFFERED).test(s.slice(0, m.index))) return true;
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

export interface PriceVerdict {
  /** The first price that is clearly a cost of credit. */
  credit: PriceHit | null;
  /** Prices the copy leaves unclear: handed back for a person to read. */
  unsure: PriceHit[];
}

/** Read every weekly or monthly price: credit, a bill, or unclear. */
export function creditPrice(lines: string[]): PriceVerdict {
  const all = sentencesOf(lines);
  const copy = lines.join('\n');
  const sells = (t: string) => SELLS_CREDIT.some((re) => offered(re, t));
  const near = (t: string) => offered(NEAR_CREDIT, t);
  const copySells = sells(copy);
  const copyNear = near(copy);
  const verdict: PriceVerdict = { credit: null, unsure: [] };
  for (let i = 0; i < all.length; i++) {
    const s = all[i]!;
    PRICE.lastIndex = 0;
    const m = PRICE.exec(s.text);
    if (!m) continue;
    const start = s.start + m.index;
    const hit = { line: s.line, start, end: start + m[0].length, match: m[0] };
    const alone = standsAlone(s.text);
    const prev = all[i - 1]?.text ?? '';
    const next = all[i + 1]?.text ?? '';
    const everydayOwn = EVERYDAY.test(s.text);
    const strongOwn = SELLS_CREDIT.some((re) => offered(re, s.text, true));
    const weakOwn = offered(NEAR_CREDIT, s.text, true);
    const creditBefore = sells(prev) || near(prev);
    let answer: 'credit' | 'unsure' | 'bill';
    // The price's own sentence decides first: "Car finance from £159 a month" is credit whatever follows.
    if (strongOwn) answer = 'credit';
    else if (weakOwn) answer = !everydayOwn || copySells || creditBefore ? 'credit' : 'unsure';
    else if (everydayOwn) answer = copySells || creditBefore ? 'unsure' : 'bill';
    else if (alone) {
      // A price on its own is labelled by the line above it: "Pet insurance / £8 a month", "Car finance / From £199 a month".
      if (creditBefore) answer = EVERYDAY.test(prev) ? 'unsure' : 'credit';
      else if (EVERYDAY.test(prev)) answer = copySells ? 'unsure' : 'bill';
      else if (EVERYDAY.test(next)) answer = copySells || sells(next) || near(next) ? 'unsure' : 'bill';
      else if (sells(next) || copySells) answer = 'credit';
      else answer = copyNear ? 'unsure' : 'bill';
    } else if (creditBefore && EVERYDAY.test(prev)) answer = 'unsure';
    else if (creditBefore || sells(next) || copySells) answer = 'credit';
    else answer = copyNear ? 'unsure' : 'bill';
    if (answer === 'credit' && !verdict.credit) verdict.credit = hit;
    if (answer === 'unsure') verdict.unsure.push(hit);
  }
  return verdict;
}
