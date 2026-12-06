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
    String.raw`savers?|saving\w*|ISAs?|pensions?|bills?|tariff|(?:gas\s+and\s+)?electricity|energy\s+(?:bills?|tariffs?|supplier)|(?:gas|water|energy)\s+bills?|SIMs?|mobile|phone\s+plans?|licen[cs]e|TV|fibre|fiber|data|contracts?|line\s+rental|airtime|energy(?![- ]efficien)|direct\s+debit|rooms?|lenses|flowers|titles|ink|(?:free\s+)?trials?|cancel\s+any\s?time|cottages?|lodges?|holidays?|breaks?|stays?|nights?|hotels?|(?:car|van|tool)\s+hire|bookkeeping|payroll|study|learn|courses?|assistants?|servic(?:e|ing)\s+plans?|servicing|credit\s+(?:reports?|scores?|files?|ratings?)|librar(?:y|ies)|lessons?|coaching|tuition|hire(?!\s+purchase)|` +
    String.raw`donat\w*|give|sponsor\w*|fitness|classes|club|meal\s+kits?|budget\w*|magazines?|newsletters?|apps?|rescue|breakdown|lounge|` +
    String.raw`(?:current|bank|packaged|premium|premier|savings)\s+accounts?|premium\s+(?:is|plan|tier)|accounts?\s+(?:costs?|fees?)|` +
    String.raw`help\s+to\s+save|put\s+(?:in|away)|pay\s+in(?=\s+(?:£|GBP|up\s+to|just|only|as\s+little|from|regular|monthly|each|whatever))|save(?=\s+(?:just\s+|only\s+|up\s+to\s+)?(?:£|GBP|\d)))\b`,
  'i',
);

/**
 * Clear borrowing: enough on its own to call a price in the same sentence (or a lone price under it) a cost
 * of credit. Everything vaguer only hands the price back for a person to read.
 */
const CLEAR_CREDIT = [
  /\bPCP\b|\b(?:on|via)\s+HP\b(?!\s+[A-Z])|\bHP\s+(?:finance|agreement|deal|terms|available|from|over|or\s+PCP)\b/,
  /\b(?:personal\s+contract\s+purchase|hire\s+purchase|(?:on|interest[- ]free|0\s?%|instant|store|easy|flexible|shopping)\s+credit|credit\s+(?:provided|agreement|broker|facility|accounts?|limits?|line))\b/i,
  /\b(?:APR|representative\s+(?:example|APR)|buy\s+now,?\s+pay\s+later|BNPL|pay\s+in\s+(?:3|4|three|four)\b|catalogue\s+(?:accounts?|credit)|customer\s+deposit)\b/i,
  // Finance on offer, not finance as a subject ("help with finance, payroll and tax", "study finance from £49").
  /\b(?:(?:car|van|vehicle|motor|motorbike|bike|caravan|motorhome|campervan|boat|retail|interest[- ]free|flexible)\s+finance|(?<!\b(?:and|personal|business|corporate|study|studying|learn|learning|in|of|public|your|my|with)\s)\b[a-z]+\s+finance\s+(?:from\s+£|for\s+all|made\s+easy|specialists?)|on\s+finance\b(?!\s*,|\s+(?:and|or)\s)|0\s?%\s+(?:APR\s+)?finance|finance\s+(?:available|options?|deals?|plans?|offers?|provided|agreement|example|made\s+easy|for\s+all|specialists?)|(?:finance|credit)\s+(?:is\s+)?subject\s+to\s+status)\b/i,
  // A loan of money, not a loan car or an instrument on loan: the kind of loan or its amount says so.
  /^\s*(?:personal\s+)?loans?\s*[.!:]?\s*$|\b(?:need|want|apply\s+for|get|take\s+out)\s+a\s+(?:personal\s+)?loan\b|\bloan\s+(?:applications?|approved|approval|decisions?)\b/i,
  /\b(?:(?:personal|car|van|home\s+improvement|short[- ]term|payday|guarantor|logbook|secured|unsecured|business|debt\s+consolidation|consolidation|student|bridging|instalment)\s+loans?\b|loans?\s+(?:of|from|up\s+to|between)\s+£|borrow(?:ing)?\s+(?:(?:up\s+to|from|between)\s+)?£|repayments?\s+(?:of|from)\s+£)/i,
  // A lender named as the lender: "with Vauxhall Finance", "credit provided by Marlow Credit Ltd".
  /\b(?:with|by|from|through)\s+(?!(?:Universal|Pension|Tax|Working|Child|Student|Free|Your|Personal)\b)[A-Z][\w&'’-]+\s+(?:Finance|Credit)\b(?!\s+(?:Union|Tracker|News|Score|Report|Check|Rating|File|Monitoring|Expert|Builder|Health|Alerts?|accepted))/,
];

/** Vaguer borrowing words: a price beside them is handed back, never flagged on their word alone. */
const SOME_CREDIT = [
  /\b(?:pay\s+weekly|weekly\s+payments?|instant\s+decisions?|loans?|borrow\w*|lend\w*|repay\w*|financ(?:e|ed|ing)|credit\s+cards?|instal?lments?|subject\s+to\s+status|spread(?:ing)?\s+(?:the\s+cost|(?:your\s+)?payments?)|pay\s+later|pay\s+nothing\s+(?:today|now|until|for)|(?:on|with)\s+finance|finance\s+(?:from|over)|monthly\s+(?:re)?payments?\s+of|pay\s+monthly\s+(?:for|on|with))\b/i,
  /\b(?:(?:with|by)\s+HP|[A-Z][\w&'’-]+\s+(?:Finance|Credit))\b/,
];

/** A borrowing word after these is not borrowing on offer: "we also offer loans", "behind on repayments", "pay by credit card". */
const NOT_OFFERED =
  /\b(?:(?:pay\s+(?:by|with)|also|behind\s+on|struggling\s+with|track(?:ing)?|covers?|not\s+(?:a|available)|if\s+you\s+(?:only\s+)?have)(?:\s+[\w,'’]+){0,5}|no)\s+$/i;

// In the price's own sentence "also" is the offer itself: "Now also available on finance from £99 a month".
const NOT_OFFERED_OWN =
  /\b(?:(?:pay\s+(?:by|with)|behind\s+on|struggling\s+with|track(?:ing)?|covers?|not\s+(?:a|available)|if\s+you\s+(?:only\s+)?have)(?:\s+[\w,'’]+){0,5}|no)\s+$/i;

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
  const clear = (t: string, own = false) => CLEAR_CREDIT.some((re) => offered(re, t, own));
  const some = (t: string, own = false) => clear(t, own) || SOME_CREDIT.some((re) => offered(re, t, own));
  const copySome = some(copy);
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
    const everyOwn = EVERYDAY.test(s.text);
    const everyPrev = EVERYDAY.test(prev);
    const everyNext = alone && EVERYDAY.test(next);
    let answer: 'credit' | 'unsure' | 'bill';
    // Flag only on clear borrowing in the price's own sentence, in the sentence just before it, or for a lone
    // price in the line under it, with nothing about a bill or cover beside it. Anything less is handed back.
    if (clear(s.text, true)) answer = everyOwn ? 'unsure' : 'credit';
    // Two steps back when the sentence between also talks borrowing: "Sofas on finance. Pay nothing today. Then just £25 a month."
    else if ((clear(prev) || (some(prev) && clear(all[i - 2]?.text ?? ''))) && !everyOwn)
      answer = everyPrev || everyNext || EVERYDAY.test(all[i - 2]?.text ?? '') ? 'unsure' : 'credit';
    else if (clear(next) && !everyOwn && !(alone && everyPrev)) answer = EVERYDAY.test(next) ? 'unsure' : 'credit';
    else if (some(s.text, true) || some(prev) || (alone && some(next))) answer = 'unsure';
    else if (everyOwn || everyPrev || everyNext) answer = copySome ? 'unsure' : 'bill';
    else answer = copySome ? 'unsure' : 'bill';
    if (answer === 'credit' && !verdict.credit) verdict.credit = hit;
    if (answer === 'unsure') verdict.unsure.push(hit);
  }
  return verdict;
}
