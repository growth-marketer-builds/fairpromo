import { creditPrice } from './credit-price.js';
import { moneyShapes } from './shapes.js';
import { PRODUCTS, PRODUCT_LABELS } from './types.js';
import type { CheckSettings, Finding, Product, Report, Rule, RulePack, Severity } from './types.js';
import { readability } from './readability.js';
import { normalise, toOriginal } from './normalise.js';

/**
 * What a check with no finding says. Pattern rules read the wording they know, so FairPromo never says copy has no
 * issues: it says no rule matched and that a person still reads it. Changed after the eleventh review.
 */
export const CLEAN_SUMMARY =
  'No rule matched. This is not a sign-off: FairPromo reads only the wording its rules know, so a person still reads the copy before it goes out.';
export const DISCLAIMER =
  "FairPromo is a pre-check, not legal advice. It can miss issues and can flag lines that are fine. A qualified compliance or legal professional must review and approve every communication before it is published. “No rule matched” does not mean a communication is compliant. The software is provided as is, without warranty, under the PolyForm Shield License 1.0.0.";

/** Which packs cover which countries. The AI and advertising claims pack runs everywhere. */
export const COUNTRY_PACKS: Record<string, string[]> = {
  GB: ['uk-fca', 'uk-fca-credit'],
  US: ['us-sec', 'us-finra', 'us-credit'],
  CA: ['ca-ciro'],
  SG: ['sg-mas'],
  HK: ['hk-sfc'],
  AU: ['au-asic'],
  AE: ['uae'],
  SA: ['saudi-cma'],
};
export const EU_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
];
for (const c of EU_COUNTRIES) COUNTRY_PACKS[c] = ['eu-mica'];
// "EU" on its own, as the CLI or an API caller may pass it, means the EU rules too.
COUNTRY_PACKS.EU = ['eu-mica'];
export const ALWAYS_PACKS = ['ai-and-advertising-claims'];

export function packsForCountries(countries: string[], available: string[]): string[] {
  const wanted = new Set<string>(ALWAYS_PACKS);
  for (const c of countries) for (const p of COUNTRY_PACKS[c.toUpperCase()] ?? []) wanted.add(p);
  return [...wanted].filter((p) => available.includes(p));
}

const regexCache = new Map<string, RegExp>();
function re(pattern: string, global = false): RegExp {
  const key = (global ? 'g:' : '') + pattern;
  let r = regexCache.get(key);
  if (!r) {
    r = new RegExp(pattern, global ? 'gi' : 'i');
    regexCache.set(key, r);
  }
  r.lastIndex = 0;
  return r;
}

/**
 * Words that deny the claim that follows them: "we can't guarantee", "nobody can promise you a",
 * "there is no such thing as a", "not". Only a short run of linking words may sit between the denial
 * and the match, so "don't miss out on guaranteed returns" is still read as a promise. A denial
 * of two things at once, as in "not backed or guaranteed by any government", denies both.
 */
const NEGATION = new RegExp(
  String.raw`(?:^|[^\w'’])(?:can(?:'|’)?t|cannot|can\s+not|could(?:n(?:'|’)?t|\s+not)|nobody|no[\s-]?one|nothing|none|no|neither|nor|not|never|do\s+not|don(?:'|’)?t|does\s+not|doesn(?:'|’)?t|did\s+not|didn(?:'|’)?t|will\s+not|won(?:'|’)?t|isn(?:'|’)?t|aren(?:'|’)?t|wasn(?:'|’)?t|no\s+such\s+thing\s+as|refus(?:e|es|ed)\s+to)` +
    String.raw`(?:\s+(?:can|could|will|would|be|ever|always|really|fully|completely|totally|entirely|truly|honestly|100%|an?|any|the|your|you|our|its?|this|that|such|is|are|offer|offers|promise|promises|give|gives|provide|provides|make|makes|say|says|claim|claims|call|calls|guarantee|guarantees|investments?|funds?|products?|portfolios?|money|capital|returns?|income|profits?|crypto|coins?|tokens?|strateg(?:y|ies)|picks?|trades?|traders?|signals?|bots?|systems?|methods?|plans?|assets?|shares|stocks?|markets?|investors?|thing|as|been|being|you(?:'|’)ll|we(?:'|’)ll|it(?:'|’)ll|they(?:'|’)ll|(?:[£$€]|[A-Z]{1,3}\$|(?:AED|SAR|SGD|USD|CAD|AUD|HKD|EUR|GBP)\s?)\d[\d,.]*k?|\w+(?:ed|en),?\s+(?:or|nor)))*\s+$`,
  'i',
);
// "There is no safer place" and "never been a better time" deny nothing: a comparative after the denial still makes the claim.
const COMPARATIVE = /^(?:safer|securer|steadier|stabler|better|smarter|more|less|lower|higher|bigger|greater|easier|surer)\b/i;
// "No safer than", "isn't any better than": a comparison denied outright, which a comparative does not save.
const DENIED_COMPARISON = /(?:^|[^\w'’])(?:no|not|never|hardly|scarcely|n(?:'|’)t(?:\s+any)?|not\s+any)\s+$/i;
const COMPARED_TO = /^(?:(?:more|less)\s+)?[\w-]+\s+than\b/i;
/**
 * A promise denied with a short subject in between: "we can't promise this rate will", "no one can
 * guarantee the fund will", "we don't know if prices will". The subject may be any few words, so
 * the denial covers what follows the modal. It never reaches back past the end of a sentence.
 */
const DENIED_PROMISE = new RegExp(
  String.raw`(?:^|[^\w'’])(?:can(?:'|’)?t|cannot|can\s+not|could(?:n(?:'|’)?t|\s+not)|won(?:'|’)?t|will\s+not|don(?:'|’)?t|do\s+not|doesn(?:'|’)?t|does\s+not|never|nobody\s+can|no[\s-]?one\s+can)` +
    String.raw`\s+(?:\w+\s+)?(?:promise|guarantee|say|claim|predict|know\s+(?:for\s+sure\s+)?(?:if|whether|that))\s+(?:that\s+)?(?:(?:[\w%'’-]+\s+){0,4}?(?:will|would|can|could|is|are|to)|there(?:'|’)s|there\s+(?:is|are|will\s+be)|it(?:'|’)s|you(?:'|’)ll|you(?:'|’)re)(?:\s+(?:always|ever|still|be|keep|continue\s+to|definitely|really))*\s+$`,
  'i',
);
/**
 * A wider denial: a denial word, then up to six words of the same clause, then the match, as in
 * "nothing in investing is risk-free", "we are not saying the market will go up" or "holding a
 * licence does not mean your investment is safe". It never crosses a sentence end, a comma, a
 * colon or a dash, nor a joining word such as "and" or "but", so "no fees, guaranteed 5%" and "no
 * lock-in and guaranteed returns" are still promises. Words that turn a denial into a push ("don't
 * miss", "never worry", "nothing beats", "no one offers better") stop it too, and so do verbs that
 * protect the claim ("markets cannot touch your guaranteed 6%"). A denial by "no" or
 * "nobody" needs a verb in between ("no strategy can guarantee"), so "no hidden fees on our
 * guaranteed bond" is still read as a promise, unless the words between are a list joined by "or"
 * or "nor": "we offer no sign-up rewards or free credit" denies both.
 */
const DENIAL_WORD = String.raw`refus(?:e|es|ed)\s+to|can(?:'|’)?t|cannot|can\s+not|could(?:n(?:'|’)?t|\s+not)|nobody|no[\s-]?one|nothing|none|no|neither|nor|not|never|do\s+not|don(?:'|’)?t|does\s+not|doesn(?:'|’)?t|did\s+not|didn(?:'|’)?t|will\s+not|won(?:'|’)?t|is\s+not|isn(?:'|’)?t|are\s+not|aren(?:'|’)?t|wasn(?:'|’)?t|shouldn(?:'|’)?t|wouldn(?:'|’)?t`;
const WIDE_DENIAL = new RegExp(String.raw`(?:^|[^\w'’])(${DENIAL_WORD})((?:\s+[\w'’%$£€./&-]+){0,6})\s+$`, 'i');
// The word straight after a denial that makes it a push, not a denial.
// Idioms that only sound like a denial ("no ifs or buts", "no strings", "no question") are here too.
const PUSH_AFTER_DENIAL = new RegExp(
  String.raw`^(?:miss\w*|wait\w*|delay\w*|hesitat\w*|forget|settle|let|worry\w*|stress\w*|sweat|fear|panic` +
    String.raw`|need\w*|have|has|wonder\w*|matter|doubt\w*|longer|more|less|only|just|but|buts|ifs|beat\w*` +
    String.raw`|compar\w*|match\w*|else|other|go|fail|lose|afford|help|believe|regret|lie|kidding|joking|to` +
    String.raw`|surprise\w*|question\w*|stop|leave|limit\w*|catch|strings|risk\w*|loss\w*|lock\w*|fees?` +
    String.raw`|charges?|hidden|hassle|fuss|excuses?|problem\w*|exception\w*|brainer)$`,
  'i',
);
// Words inside the run that end the denial: a new clause, or a comparison that makes the claim.
const BREAKS_DENIAL = new RegExp(
  String.raw`^(?:and|but|yet|so|plus|because|while|whereas|though|although|then|instead|unlike|better|higher` +
    String.raw`|more|bigger|greater|safer|faster|lower|cheaper|stronger|easier|surer|best|else|other|beats?` +
    String.raw`|than|compares?|matches|rival\w*)$`,
  'i',
);
/**
 * Verbs that protect the claim rather than deny it: "markets cannot touch your guaranteed 6%",
 * "neither inflation nor a crash can dent your returns". What is denied is the harm to the claim,
 * so the claim itself still stands. Anywhere in the run, one of these ends the denial.
 */
const PROTECTS_CLAIM = new RegExp(
  String.raw`^(?:touch\w*|affect\w*|stop\w*|beat\w*|hurt\w*|shake\w*|shook|harm\w*|dent\w*|erode\w*` +
    String.raw`|threaten\w*|ruin\w*|derail\w*|rattle\w*|dampen\w*|undermine\w*|endanger\w*|jeopardi[sz]e\w*` +
    String.raw`|disrupt\w*|wipe\w*|shrink\w*|eat|eats|budge|faze\w*|spoil\w*)$`,
  'i',
);
/**
 * A claim word that modifies a thing the reader already has: "your guaranteed 6% return", "our
 * risk-free bond". A denial in front ("nothing can touch your guaranteed return") is about something
 * else, so it does not deny the claim.
 */
const OWNED_CLAIM_BEFORE = /(?:^|[^\w'’])(?:your|our|their|its|his|her|my)\s+$/i;
const CLAIM_MODIFIER = /^(?:guaranteed|risk[- ]free|riskless|capital[- ](?:protected|guaranteed|secure)|protected|secure|assured|fixed|locked[- ]in)\s+\S/i;
// Words that tie the run to something else ("no hidden fees on our guaranteed bond"), so it is not a list of denied things.
const NOT_A_LIST = /^(?:on|in|with|for|from|at|of|by|to|our|your|their|my|its|his|her|this|these|those)$/i;
const HAS_VERB = new RegExp(
  String.raw`^(?:is|are|was|were|be|been|can|could|will|would|should|may|might|must|does|do|did|has|have|had` +
    String.raw`|means?|says?|said|claims?|promises?|guarantees?|offers?|gives?|makes?|keeps?|protects?|stays?` +
    String.raw`|remains?|comes?|goes?|gets?|works?|knows?|predicts?|ensures?)$`,
  'i',
);
function wideDenial(before: string): boolean {
  // Only the clause the match sits in: back to the last sentence end, comma, colon or dash.
  const clause = before.replace(/^[\s\S]*(?:[.!?;:,()\[\]"“”]|\s[-\u2013\u2014]\s|[\u2013\u2014])/, ' ');
  const m = WIDE_DENIAL.exec(clause);
  if (!m) return false;
  if (/^not$/i.test(m[1]!.trim()) && /\bwhy\s*$/i.test(clause.slice(0, m.index + 1))) return false;
  const words = (m[2] ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length && PUSH_AFTER_DENIAL.test(words[0]!)) return false;
  if (words.some((w) => BREAKS_DENIAL.test(w) || PROTECTS_CLAIM.test(w))) return false;
  if (words.length && /^(?:no|none|nobody|no[\s-]?one|nothing|neither)$/i.test(m[1]!.trim()) && !words.some((w) => HAS_VERB.test(w))) {
    // A list of denied things shares one "no": "no sign-up bonus or referral rewards", "neither a
    // bonus nor free credit". Without "or" or "nor" the run is a promise: "no hidden fees on our guaranteed bond".
    const list = words.some((w) => /^(?:or|nor)$/i.test(w)) && !words.some((w) => NOT_A_LIST.test(w));
    if (!list) return false;
  }
  return true;
}

/**
 * A warning about other people's claims: "don't trust anyone who says you can't lose", "beware of
 * anyone promising guaranteed returns", "if someone tells you it's risk-free, walk away".
 */
const REPORTED_WARNING = new RegExp(
  String.raw`(?:\bbeware\b|\bbe\s+(?:wary|careful|suspicious|cautious|sceptical|skeptical)\b|\bwatch\s+out\b|\bsteer\s+clear\b|\bdon(?:'|’)?t\s+(?:trust|believe|fall\s+for)\b|\bdo\s+not\s+(?:trust|believe|fall\s+for)\b|\bnever\s+(?:trust|believe)\b|\bavoid\s+(?:anyone|anybody|any\s+(?:firm|offer|scheme|promise|claim|one)s?|firms?|offers?|promises?|claims?|schemes?|people|those)\b|\bred\s+flags?\b|\bwarning\s+signs?\b|\bscam\w*|\bfraudsters?\b|\b(?:anyone|anybody|someone|somebody)\s+(?:who|that)\s+(?:\w+\s+)?(?:says?|said|claims?|promises?|tells?|offers?|guarantees?|insists?)\b|\b(?:anyone|anybody|someone|somebody|people|firms?|ads?|websites?|apps?)\s+(?:saying|claiming|promising|telling\s+you|offering|guaranteeing|insisting)\b|\bif\s+(?:someone|anyone|somebody|a\s+\w+)\s+(?:\w+\s+){0,2}?(?:says?|saying|claims?|claiming|promises?|promising|tells?|telling|offers?|offering|guarantees?|guaranteeing)\b|\b(?:callers?|cold[- ]callers?|texts?|messages?|emails?)\s+(?:\w+\s+)?(?:offering|promising|claiming|saying|that\s+(?:offer|promise|claim))\b)[^.!?;]{0,80}$`,
  'i',
);
/** "Is this risk-free? No." A question that the copy answers with a denial straight after. */
const DENIED_ANSWER =
  /^[^.!?\n]*\?(?:\s*[^.!?\n]{1,40}\?)*\s*["'”’)]*\s*(?:(?:no|nope|never|not\s+(?:at\s+all|really|quite|exactly|always|necessarily|here|ever|with\s+us|from\s+us|at\s+[A-Z][\w-]*)|absolutely\s+not|of\s+course\s+not|sadly\s+not|unfortunately\s+not|definitely\s+not|certainly\s+not)\s*(?:[.,!;:\u2014\u2013-]|$)|no\s+(?:investment|one|fund|strategy|product|portfolio|asset|return|guarantee|platform|coin|token)s?\b|not\s+(?:when|for|with|in|if|once|since)\s+\w|[^.!?\n]{0,40}\b(?:says?|said|answers?|answered|the\s+answer\s+is)\s*:?\s*["'“‘]?(?:no|nope|never)\b)/i;

/**
 * "Guaranteed returns do not exist", "risk-free returns are a myth": the claim is named only to say it
 * is not real. Added after the seventh review on 5 December 2026.
 */
const DENIED_EXISTS =
  /^\s*(?:[\w-]+\s+){0,2}?(?:(?:do|does|did)(?:\s+not|n(?:'|’)t)\s+(?:really\s+|actually\s+|truly\s+)?exist\b|(?:is|are)\s+(?:(?:just|only|simply|all|still)\s+)?(?:an?\s+)?(?:myths?|fiction|fantas(?:y|ies)|fairy\s*tales?|lies?|illusions?|not\s+(?:a\s+)?(?:real|thing)|nonsense|impossible)\b)/i;

/** "Guaranteed returns and risk-free profits are things we never offer": the denial comes after the list. */
const DENIED_AFTER = new RegExp(
  String.raw`^[^.!?\n]{0,90}?\b(?:are|is)\s+(?:all\s+)?` +
    String.raw`(?:(?:not\s+)?(?:things?|something|claims?|promises?|words?)\s+(?:that\s+|which\s+)?` +
    String.raw`(?:we|you(?:'|’)ll|you\s+will)\s+` +
    String.raw`(?:never|not|don(?:'|’)?t|do\s+not|won(?:'|’)?t|will\s+never|ever)\b` +
    String.raw`|(?:never|not)\s+(?:offered|promised|made|sold)\s+(?:here|by\s+us|at\s+[A-Z][\w-]*))`,
  'i',
);

/** "No bank guarantee", "no government protection": a denial of the guarantee itself, a word or two before it. */
const DENIED_NOUN = /(?:^|[^\w'’])no\s+(?:[\w-]+\s+){0,2}$/i;
const GUARANTEE_NOUN = /^(?:guarantees?|protection|insurance|cover|safety\s+net)$/i;

/**
 * A denial inside the match itself, when a wide pattern runs over it: "crypto held with us isn't
 * FDIC insured", "your capital is not guaranteed". Only a denied state (insured, protected, safe)
 * counts, so "you can't lose" is still a promise.
 */
const INNER_DENIAL =
  /(?:^|[^\w'’])(?:isn(?:'|’)?t|is\s+not|aren(?:'|’)?t|are\s+not|wasn(?:'|’)?t|was\s+not|not|never|won(?:'|’)?t\s+be|will\s+not\s+be)\s+(?:(?:fully|100\s?%|completely|totally|always|entirely|necessarily|an?|the)\s+)?(?:[\w-]+\s+){0,2}?(?:insured|protected|covered|guaranteed|backed|safe|secure|risk[- ]free)\s*$/i;

/**
 * A list of denied things under one denial, split by commas: "we do not offer bonuses, free coins or
 * referral rewards", "we do not promise profits, guaranteed returns or risk-free trades". The denial
 * reaches every item when the list is closed by "or" or "nor", each item is a few words with no verb
 * and no joining word, and the head before the first comma is itself a denial. "No fees, guaranteed
 * 5%" has no "or", and "no fees" is a push, not a denial, so it is still a promise.
 */
const LIST_JOIN = /^(?:or|nor)$/i;
// A list's head may run a little longer than a plain denial: "nobody here will ever tell you an investment is risk-free, ...".
const LIST_HEAD_DENIAL = new RegExp(String.raw`(?:^|[^\w'’])(${DENIAL_WORD})((?:\s+[\w'’%$£€./&-]+){0,12})\s+$`, 'i');
// Benefit words that make a "no" or "don't" a pitch wherever they sit in the head.
const PITCH_NOUN = /^(?:fees?|charges?|commissions?|lock[\w-]*|tie[\w-]*|hidden|hassle|fuss|strings|catch\w*|minimums?|paperwork|waiting|queues?|stress\w*|worr\w*)$/i;
// "Why not enjoy guaranteed returns" asks the reader to do it.
const WHY_NOT = /\bwhy\s*$/i;
function listItemOk(item: string, max: number): boolean {
  const words = item.trim().split(/\s+/).filter(Boolean);
  // "never tell you that returns are guaranteed, that risk is zero or that you cannot lose": a list of reported clauses.
  const said = words.filter((w) => !LIST_JOIN.test(w));
  if (/^that$/i.test(said[0] ?? '') && said.length <= 6) return !said.some((w) => BREAKS_DENIAL.test(w) || PROTECTS_CLAIM.test(w));
  if (words.length > max) return false;
  return !words.some((w, i) => (HAS_VERB.test(w) || BREAKS_DENIAL.test(w) || PROTECTS_CLAIM.test(w) || NOT_A_LIST.test(w)) && !LIST_JOIN.test(w));
}
/** Whether the words before a list's first item deny it: "we do not offer", "nobody here will ever tell you an investment is". */
function headDenies(head: string): boolean {
  // The head must deny the first item: a denial word, then a few words with no push or break.
  if (/^\s*(?:no|zero)\b/i.test(head)) return false; // "No lock-in, ..." is a slogan, not a denial
  const m = LIST_HEAD_DENIAL.exec(head + ' ');
  if (!m || WHY_NOT.test(head.slice(0, m.index + 1))) return false;
  const words = (m[2] ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length || PUSH_AFTER_DENIAL.test(words[0]!)) return false;
  // A pitch word in the head ("we don't charge fees, guaranteed returns or...") makes it a sales line, not a denial.
  if (words.some((w) => PITCH_NOUN.test(w) || BREAKS_DENIAL.test(w) || PROTECTS_CLAIM.test(w))) return false;
  return true;
}

/** The first item of a denied list: "nobody will tell you it is risk-free, guaranteed or certain to grow". */
function firstListItemDenied(lineText: string, start: number, end: number): boolean {
  const after = (lineText.slice(end, end + 120).split(/[.!?;:()\[\]"“”]/)[0] ?? '');
  const tail = /^((?:[\s,]+[\w'’%$£€.-]+){0,10}?)\s*,?\s+(?:or|nor)\s+\S/i.exec(after);
  if (!tail || !/^\s*,/.test(after) || !tail[1]!.split(',').every((it) => listItemOk(it, 4))) return false;
  const before = lineText.slice(Math.max(0, start - 200), start).replace(/^[\s\S]*[.!?;:,()\[\]"“”]\s*/, '');
  return headDenies(before);
}

function listDenial(lineText: string, start: number, end: number): boolean {
  const before = lineText.slice(Math.max(0, start - 200), start).replace(/^[\s\S]*[.!?;:()\[\]"“”]\s*/, '');
  const parts = before.split(',');
  if (parts.length < 2) return false;
  const head = parts[0]!;
  const items = parts.slice(1);
  const lead = items[items.length - 1]!; // the words between the last comma and the match
  if (!items.slice(0, -1).every((it) => listItemOk(it, 4)) || !listItemOk(lead, 5)) return false;
  // The list must close with "or" or "nor", before the match or within a few short items after it.
  const after = lineText.slice(end, end + 120).split(/[.!?;:()\[\]"“”]/)[0] ?? '';
  const leadJoin = lead.trim().split(/\s+/).some((w) => LIST_JOIN.test(w));
  const tail = /^((?:\s*,?\s*[\w'’%$£€.-]+){0,8}?)\s*,?\s+(?:or|nor)\s+\S/i.exec(after);
  // The match may itself close the list: "staking rewards, guaranteed APY or risk-free gains".
  const tailOk = (!!tail && tail[1]!.split(',').every((it) => listItemOk(it, 4))) || /\s(?:or|nor)\s/i.test(lineText.slice(start, end));
  if (!leadJoin && !tailOk) return false;
  // "No lock-ins, hidden fees or guaranteed returns": every item hangs on the opening "no", closed by "or".
  if (/\b(?:or|nor)\s*$/i.test(lead) && /^\s*(?:no|without|zero)\s+\S/i.test(head) && !head.trim().split(/\s+/).slice(1).some((w) => HAS_VERB.test(w) || BREAKS_DENIAL.test(w))) return true;
  return headDenies(head);
}

const SCAM_BEFORE = /\b(?:scam\w*|fraud\w*|con\s+(?:artists?|men|merchants?)|crooks?|fake\s+(?:firms?|brokers?|platforms?|advisers?|advisors?)|ponzi|pyramid\s+schemes?)\b/i;
const REPORTED_BY_THEM = /^\s*(?:they|these\s+\w+|such\s+\w+|those\s+\w+|the\s+(?:scammers?|fraudsters?|crooks?))\s+(?:\w+\s+){0,2}?(?:promise|claim|say|tell\s+(?:you|people|victims)|guarantee|insist|swear|pretend)s?\b/i;

function negated(lineText: string, start: number, match: string, end = start + match.length): boolean {
  if (INNER_DENIAL.test(match)) return true;
  if (listDenial(lineText, start, end) || firstListItemDenied(lineText, start, end)) return true;
  if (GUARANTEE_NOUN.test(match.trim()) && DENIED_NOUN.test(lineText.slice(Math.max(0, start - 40), start))) return true;
  const before = lineText.slice(Math.max(0, start - 160), start);
  const sentence = before.replace(/^[\s\S]*[.!?]\s/, '');
  // "How do scammers work? They promise you cannot go wrong.": a promise the sentence before puts in a
  // scammer's mouth is reported, not made.
  if (SCAM_BEFORE.test(before.slice(0, before.length - sentence.length).slice(-160)) && REPORTED_BY_THEM.test(sentence)) return true;
  // A comparative still makes the claim ("never been a better time"), and "nothing can touch your
  // guaranteed 6%" denies harm to a claim the reader is told they own. Neither is read as a denial,
  // though a warning about someone else's claim, or a question answered "no", still is.
  const compared = COMPARATIVE.test(match) && !(COMPARED_TO.test(match) && DENIED_COMPARISON.test(before));
  const stands = compared || (CLAIM_MODIFIER.test(match) && OWNED_CLAIM_BEFORE.test(before));
  return (
    (!stands && (NEGATION.test(sentence.slice(-80)) || DENIED_PROMISE.test(sentence) || wideDenial(sentence))) ||
    REPORTED_WARNING.test(sentence) ||
    // "If anyone guarantees profit, walk away": the promise word itself is what someone else says.
    (/^(?:guarantee|promise|swear)/i.test(match.trim()) && REPORTED_WARNING.test(sentence + match)) ||
    DENIED_ANSWER.test(lineText.slice(end)) ||
    DENIED_EXISTS.test(lineText.slice(end)) ||
    (DENIED_AFTER.test(lineText.slice(end)) && !/\bwe\s+(?:do|will|always)\b/i.test(lineText.slice(end, end + 90).split(/[.!?]/)[0] ?? ''))
  );
}

/**
 * Names of real schemes and products that contain a guarantee or protection word but promise
 * nothing: "the guaranteed minimum pension", "the Financial Services Compensation Scheme", "a
 * guarantor loan", "the annuity's guarantees are subject to the claims-paying ability". A match
 * inside one of these is not a promise. Only guarded rules read this, so a rule built on the scheme
 * name itself still sees it.
 */
const DEFINED_TERMS = new RegExp(
  [
    String.raw`\bguaranteed\s+minimum\s+pensions?\b(?:\s*\(GMPs?\))?`,
    String.raw`\bguaranteed\s+annuity\s+(?:rates?|options?)\b`,
    String.raw`\bguaranteed\s+investment\s+certificates?\b`,
    String.raw`\bguaranteed\s+(?:minimum\s+)?(?:death|withdrawal|accumulation)\s+benefits?\b`,
    String.raw`\bguarantor\s+loans?\b`,
    String.raw`\bpension\s+protection\s+fund\b`,
    String.raw`\b(?:financial\s+services\s+compensation|deposit\s+(?:guarantee|protection|insurance)|investor\s+compensation)\s+schemes?\b`,
    String.raw`\b[\w'’]+\s+guarantees?\s+(?:are|is)\s+(?:subject\s+to|backed\s+only\s+by)\s+the\s+(?:claims[- ]paying\s+ability|financial\s+strength)\b`,
  ].join('|'),
  'gi',
);
function definedSpans(lineText: string): [number, number][] {
  const out: [number, number][] = [];
  DEFINED_TERMS.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = DEFINED_TERMS.exec(lineText))) out.push([m.index, m.index + m[0].length]);
  return out;
}

/** Whether a pattern matches a line at least once where the words before it do not deny it. */
function liveMatch(pattern: string, lineText: string): boolean {
  const g = re(pattern, true);
  let m: RegExpExecArray | null;
  while ((m = g.exec(lineText))) {
    if (m[0].length === 0) {
      g.lastIndex++;
      continue;
    }
    if (!negated(lineText, m.index, m[0], m.index + m[0].length)) return true;
  }
  return false;
}

export function anyMatch(patterns: string[] | undefined, text: string): boolean {
  return (patterns ?? []).some((p) => re(p).test(text));
}

/** Whether a rule runs for these settings and products, before its own patterns are read. */
export function ruleApplies(rule: Rule, settings: CheckSettings, products: Product[]): boolean {
  if (rule.contentTypes && !rule.contentTypes.includes(settings.contentType)) return false;
  if (rule.audiences && !rule.audiences.includes(settings.audience)) return false;
  if (rule.products && !rule.products.some((p) => products.includes(p))) return false;
  return true;
}

/** Words that say what the copy promotes. Several can match, and copy with none runs every rule. */
const PRODUCT_WORDS: Record<Product, string> = {
  crypto: String.raw`\b(crypto\w*|bitcoin|btc|eth(ereum)?|solana|tokens?|tokeni[sz]\w*|stablecoins?|usdt|usdc|defi|nfts?|web3|blockchain|altcoins?|memecoins?|coins?|(virtual|digital)\s+assets?|staking|airdrops?|hodl|on-?chain|monero|xmr|zcash|privacy\s+coins?|VARA|MiCA|CASPs?|(?<!(?:apple|google|samsung|mobile|phone|digital|leather|payment|pay|your|the)\s)(?<!e-)wallets?(?!\s+(?:app\s+)?(?:pay|top[- ]?ups?|friendly|will))|redeem\w*\s+(?:\w+\s+){0,3}at\s+par\s+(?:value\s+)?(?:at\s+any\s+time|on\s+(?:request|demand)))\b`,
  // A promise that money will grow, double or be worth more is an investment claim, whatever the copy calls the pot.
  investments: String.raw`\b(invest\w*|funds?\b(?!\s+(in|into|to|could|will|can|arrive|reach|available|sent|paid|released?|as\s+soon|at\s+(closing|completion)|same|the\s+same|today|tomorrow|next|the|your|a|an|it|this|that|my|our)\b)|portfolios?|shares|(?<!in\s)stocks?|equit(y|ies)|(?<!\b(?:(?:one|two|three|four|five|\d+)[\s-](?:year|month)(?:\s+fixed)?|fixed[\s-](?:rate|term)|savings|deposit)\s)bonds?|isas?|sipps?|pensions?|etfs?|(?<!tax\s)returns?|dividends?|wealth|trading|trade|brokerage|securities|pots?|will\s+(double|triple|\d+x|grow|go\s+up|beat\s+the\s+market|outperform)|(grow|worth)\b[^.\n]{0,25}\d+(\.\d+)?\s?%)`,
  savings: String.raw`\b(savings?|savers?|aer|easy[\s-]access|fixed[\s-]rate\s+(saver|bond|account)s?|(notice|deposit|current)\s+accounts?|interest\s+rates?|(?<!\b(?:customer|no|zero|nil|low|small)\s|£[\d,.]+k?\s|£0\s)deposits?(?!\s+(?:contribution|paid|required))|((one|two|three|four|five|\d+)[\s-](year|month)(\s+fixed)?|fixed[\s-]term|savings|deposit)\s+bonds?)\b`,
  // A loan's "one lower monthly payment" or "consolidate your cards" is about the loan, not a payments product.
  payments: String.raw`\b((?<!\b(?:monthly|lower|minimum|down|loan|card|mortgage|repayment|instal?ment|final|balloon|weekly)\s+)payments?(?!\s+(?:of|from|as\s+low\s+as)\b)|pay\s+(anyone|friends|in\s+store|online)|send(ing)?\s+money|money\s+transfers?|transfers?|e-?money|debit\s+cards?|prepaid|remittances?|fx|exchange\s+rates?|(?<!\b(?:consolidate|consolidating|clear|pay\s+off|paying\s+off)\s+(?:(?:all\s+)?(?:your|of\s+your|those|the)\s+)?(?:credit\s+|store\s+)?)cards?)\b`,
  credit: String.raw`\b(loans?|apr|pcp|pay\s+weekly|(optional\s+)?final\s+payments?|balloon\s+payments?|guaranteed\s+future\s+value|GMFV|\w+\s+finance\s+(for|with|made|specialists?)|credit\s+histor(y|ies)|credit\s+accounts?|(instant|store|shopping)\s+credit|spread\s+(your\s+)?payments|personal\s+contract\s+purchase|hire\s+purchase|catalogue\s+(account|credit)|customer\s+deposit|(on|with)\s+finance|credit\s+cards?|borrow\w*|mortgages?|overdrafts?|bnpl|buy\s+now,?\s+pay\s+later|pay\s+(in\s+(3|4|three|four)|later|monthly)|credit\s+(limit|line|score|check|history)s?|(car|motor|vehicle|0\s?%|interest[- ]free)\s+finance|finance\s+(options?|available|deals?)|financ(e|ing)\s+(your|a|the)\b|financing\s+(provided|offered|through|by)|auto\s+(loans?|credit|financing)|0\s?%\s+on\s+(purchases|balance\s+transfers)|purchase\s+rate|credit\s+(trouble|problems|is\s+subject\s+to\s+status)|subject\s+to\s+status|logbook|guarantor\s+loans?|financing\s+(options?|available|plans?|offers?)|payday|lend(er|ers|ing)|instal?lments?|representative\s+example|balance\s+transfers?|(nothing|zero|no\s+money)\s+down|\d+\s+monthly\s+payments\s+of|down\s+payments?|finance\s+charges?|finance\s+rates?|credit\s+approval|annual\s+percentage\s+rates?|(a|per)\s+month\s+for\s+\d+\s+months|split\s+(it|(the|your|any)(\s+\w+){1,3})\s+(into|over|across)\s+(\d+|three|four|six|twelve)|(interest[- ]free|equal)\s+(payments|instal?ments))\b`,
};

/** The products the copy seems to promote, from its own words. Empty when it does not say. */
// Tickers are only read in capitals, so "sol" or "link" in a sentence is not a coin. "$KORA" is a ticker, "$30" is not.
const TICKERS = /\b(?:BTC|ETH|SOL|XRP|ADA|DOGE|BNB|DOT|AVAX|MATIC|LTC|TRX|SHIB|LINK|TON|PEPE)\b|\$[A-Z]{2,6}\b/;

/**
 * Cues that open a product gate in every pack, besides the pack's own cues. Narrower than the words
 * that pick the product on the page: these must mean the product on their own. Tickers are read in
 * capitals only, so "sol" or "link" in a sentence is not a coin.
 */
const GATE_CUES: Partial<Record<Product, RegExp>> = {
  crypto: new RegExp(
    String.raw`\b(?:BTC|ETH|SOL|XRP|ADA|DOGE|BNB|AVAX|MATIC|LTC|TRX|SHIB|TON|PEPE|USDT|USDC)\b|\$[A-Z]{2,6}\b|` +
      String.raw`\b(?:[Cc]rypto\w*|[Bb]itcoin|[Ee]thereum|[Ss]olana|[Dd]ogecoin|[Aa]ltcoins?|[Mm]emecoins?|[Ss]tablecoins?|[Oo]n-?chain|[Aa]irdrop(?:s|ped)?|[Ss]tak(?:e|ed|ing)\s+(?:rewards?|yields?|your|it|them|\w+\s+tokens?)|[Ss]taking|DeFi|[Ww]eb3|NFTs?|HODL|[Hh]odl)\b|` +
      String.raw`(?<!(?:[Aa]pple|[Gg]oogle|[Ss]amsung|[Mm]obile|[Pp]hone|[Ll]eather|e-|E-)\s?)\b[Ww]allets\b|\b(?:[Cc]rypto|[Dd]igital\s+asset|[Hh]ardware|[Cc]old|[Hh]ot|[Ss]elf-custody|[Nn]on-custodial|[Ww]eb3)\s+wallets?\b|\b[Ww]allet\s+address(?:es)?\b`,
  ),
};

/** Words that push the reader to buy, invest or act, or that sell a return. */
const PROMO_CUE = new RegExp(
  String.raw`\b(?:invest(?:ing|ment|or)?s?|buy|purchase|trade|trading|stake|staking|deposit` +
    String.raw`|open\s+an\s+account|sign\s+up|join\s+(?:now|today|us|thousands|the)` +
    String.raw`|start\s+(?:investing|trading|saving|today|now)|apply|download|get\s+started|earn|returns?|yield` +
    String.raw`|APY|APR|AER|profits?|gains?|grow\s+your|bonus|offer|limited|link\s+in\s+bio|don(?:'|’)t\s+miss` +
    String.raw`|act\s+now|today)\b|\d\s?%`,
  'i',
);
/** Risk words the copy already uses: "may fall", "could lose", "not guaranteed", "can move sharply". */
const OWN_RISK = new RegExp(
  String.raw`\b(?:may|might|could|can|will)\s+(?:also\s+)?` +
    String.raw`(?:fall|go\s+down|drop|lose|decline|move\s+sharply|swing)\b|\bat\s+risk\b|\bnot\s+guaranteed\b` +
    String.raw`|\bvolatil\w*|\b(?:high|significant)\s+risks?\b|\bget\s+back\s+less\b|\beither\s+way\b` +
    String.raw`|\binvest(?:ing|ments?)\s+(?:\w+\s+){0,2}involves?\s+risks?\b|\b(?:possible\s+)?loss\s+of\s+(?:principal|capital|(?:the\s+)?money\s+you\s+invest)\b`,
  'i',
);

/** "Can lose" only warns when money is what goes: "can lose nothing" and "the only thing you can lose is your worries" do not. */
const LOSE_NOT_MONEY = new RegExp(
  String.raw`\bonly\s+thing\s+[^.!?]{0,40}?\b(?:may|might|could|can|will)\s+(?:also\s+)?lose\b` +
    String.raw`|\b(?:may|might|could|can|will)\s+(?:also\s+)?lose\s+(?!(?:money|capital|cash|some|all|part|most|much|more|everything|any|what|value|it|them|out|your\s+(?:money|capital|cash|investment|savings|deposit|stake|funds?|pot|pension|shares)|the\s+(?:money|capital|value|amount|sum|lot|whole)|[\d£$€])\b)[a-z]`,
  'gi',
);
function ownRisk(text: string): boolean {
  return OWN_RISK.test(text.replace(LOSE_NOT_MONEY, ' ').replace(/\b(?:zero|no|low|without)\s+volatility\b/gi, ' '));
}

/** Words that name a product other than crypto on their own: a fund, shares, a pension, a deposit. */
const OTHER_PRODUCT_CUE = new RegExp(
  String.raw`\b(?:fund|unit\s+trusts?|ETFs?|ISAs?|SIPPs?|pensions?|shares|stocks?|bonds?|annuit(?:y|ies)` +
    String.raw`|(?:savings|deposit|current)\s+accounts?|fixed\s+deposits?|loans?|mortgages?|credit\s+cards?)\b`,
  'i',
);

const CREDIT_ALWAYS = /\b(?:bnpl|buy\s+now,?\s+pay\s+later|pay\s+in\s+(?:3|4|three|four)\b|representative\s+(?:example|apr)|\d+(?:\.\d+)?\s?%\s+(?:representative\s+)?apr)\b/i;

// "$0 down" starts with a currency sign, which a word boundary never matches after a space.
/** A weekly or monthly price and nothing else: "£9.49 a month". */
const PRICE_ONLY = /^\s*(?:(?:from|only|just|then|for|at)\s+)?(?:£|GBP\s?|\$)\d[\d,]*(?:\.\d{2})?\s*(?:(?:a|per|each|every|\/)\s*(?:month|week|mo|wk|mth)|p\/?m|p\/?w)\b\s*$/i;
const ZERO_DOWN = /(?:\$|£)0\s+down\b/i;

export function detectProducts(text: string): Product[] {
  return PRODUCTS.filter((p) => re(PRODUCT_WORDS[p]).test(text) || (p === 'crypto' && TICKERS.test(text)) || (p === 'credit' && ZERO_DOWN.test(text)));
}

/**
 * What the rules run for: what the person chose, else what the words say, else every product. Copy
 * that names no product ("Units never lose value") is read by every product's rules, so a promise is
 * never missed for want of a product word, and the report says so, so a reader can narrow it.
 */
export function effectiveProducts(text: string, settings: CheckSettings): Product[] {
  // Buy now, pay later is credit, whatever the person picked: "a payments app" selling pay-in-3 still gets the credit rules.
  if (settings.products?.length) return [...new Set([...settings.products, ...(!settings.products.includes('credit') && CREDIT_ALWAYS.test(text) ? (['credit'] as Product[]) : [])])];
  const found = detectProducts(text);
  return found.length ? found : [...PRODUCTS];
}

/**
 * Words that put money in the copy: a sum, a rate, a price, a gain or a loss, an asset. Copy with none of
 * these and no product word, which names an everyday thing ("the fire door is guaranteed to hold for 30
 * minutes", "our lift only goes one way"), is about that thing, so the promise and safety checks do not
 * read it. A short line with no subject at all ("your approval is guaranteed") is still read. Added after
 * the seventh review on 5 December 2026.
 */
const MONEY_WORDS = new RegExp(
  String.raw`[£$€¥]|\d\s?%|\b\d+(?:\.\d+)?\s?x\b|\b(?:AED|SAR|USD|SGD|HKD|CAD|AUD|EUR|GBP)\b|\b(?:money|cash|value|valuable|prices?|priced|worth|(?<!tax\s)returns?|returned|profits?|profitable|gains?|loss(?:es)?|lose|losing|lost|earn\w*|income|wealth\w*|rich|riches|millionaire|fortune|invest\w*|sav(?:e|es|er|ers|ing|ings)|deposits?|interest|yields?|pay(?:s|out|outs|ing|ment)?|paid|dividends?|capital|principal|assets?|markets?|trad(?:e|es|er|ers|ing)|banks?|banking|financ\w*|pensions?|retire\w*|salary|wages?|currency|currencies|dollars?|pounds?|euros?|bucks|grand|bonus(?:es)?|rewards?|figures?|units?|NAV|pot|nest\s+egg|portfolio|fund|funds|shares|stocks?|bonds?|coins?|tokens?|crypto\w*|bitcoin|stak(?:e|ed|ing)|win\s+rate|rates?|APY|APR|AER|double|triple|multiply|grow|growth|upside|downside|outperform\w*|underperform\w*|inflation|mortgages?|loans?|debts?|rent|bills?|paychecks?|payslips?|financially|loses|fees?|charges?|costs?)\b`,
  'i',
);
const MONEYLESS_CHECKS = new Set(['promissory-language', 'performance-claims', 'forward-looking']);
/**
 * Words for the things money copy is about: a firm, its people, its accounts and tools, its approvals. A line whose
 * subject is none of these and that has no money word ("our gardener guarantees the roses", "the fire door is
 * guaranteed to hold") is about something else. This reads the subject the other way round from a list of everyday
 * things, so a new everyday noun needs no new rule. Changed after the eighth review on 5 December 2026.
 */
const FINANCE_SUBJECT = new RegExp(
  String.raw`\b(?:approv\w*|licen[sc]\w*|regulat\w*|authori[sz]\w*|accounts?|managers?|management|advis[eo]rs?|advice|` +
    String.raw`entr(?:y|ies)|super(?:annuation)?|platforms?|apps?|wallets?|exchanges?|brokers?|brokerage|cards?|credit|` +
    String.raw`plans?|polic(?:y|ies)|insur\w*|cover|strateg(?:y|ies)|picks?|signals?|bots?|algo\w*|models?|systems?|` +
    String.raw`tips?|schemes?|offers?|deals?|products?|services?|team|firm|company|business|clients?|customers?|members?|` +
    String.raw`record|performance|results?|history|numbers|figures|research|analysts?|calls?|forecasts?|outlook)\b`,
  'i',
);
const SUBJECT = new RegExp(
  String.raw`^\s*(?:our|the|your|this|these|that|those|my|their|his|her|its)\s+((?:[\p{L}\d'’-]+\s+){0,2}?[\p{L}\d'’-]+)\s+` +
    String.raw`(?:is|are|was|were|will|won['’]t|can|can['’]t|cannot|never|always|only|guarantees?|guaranteed|promises?|` +
    String.raw`goes|go|stays?|keeps?|holds?|has|have|gets?|runs?|opens?|arrives?)\b`,
  'iu',
);
/** True when the copy opens on an everyday subject: "Our gardener guarantees...", "The lift only goes up". */
function plainSubject(text: string): boolean {
  const m = SUBJECT.exec(text.trim());
  return !!m && !FINANCE_SUBJECT.test(m[1]!);
}

/** A sum of money, a percentage or a multiple, as the rules see a figure. */
const UNREAD_FIGURE = new RegExp(
  String.raw`(?:[£$€¥]|\b(?:AED|SAR|USD|SGD|HKD|CAD|AUD|EUR|GBP)\s?)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|m|bn|million)?\b|` +
    String.raw`\b\d+(?:\.\d+)?\s?(?:%|per\s?cent\b|percent\b)|\b\d+(?:\.\d+)?\s?x\b|\b\d[\d,]*\s+(?:dollars|pounds|euros)\b` +
    // A bare number put in or taken out is a sum: "Put in 200. Take out 260."
    String.raw`|\b(?:(?:put|pay|paying|putting|take|taking|get|getting|cash|cashing|draw|drawing)\s+(?:in|out|back)|deposit\w*|stake|staking|invest|investing|withdraw\w*)\s+(?:just\s+|only\s+)?\d[\d,]*(?:\.\d+)?\b`,
  'i',
);
/** Words that put a line about money: a sum, savings, a fund, a token, a return, a price, a ticker bought. */
const MONEY_CONTEXT = new RegExp(
  String.raw`\b(?:money|cash|savings?|savers?|invest\w*|wealth\w*|profits?|returns?|income|funds?|tokens?|coins?` +
    String.raw`|crypto\w*|bitcoin|wallets?|portfolios?|capital|principal|deposits?|interest|yields?|millions?|millionaires?` +
    String.raw`|fortunes?|rich|richer|earn\w*|pays?|paid|payouts?|dividends?|stak(?:e|es|ed|ing)|trad(?:e|es|er|ers|ing)` +
    String.raw`|markets?(?!\s+(?:stalls?|towns?|squares?|days?|halls?|gardens?|places?|traders?))|balances?|pensions?|retire\w*|stocks?|shares|bonds?|notes|presale|prices?|cheques?|checks` +
    String.raw`|fees|university\s+fees|mortgages?|ATM|cash\s+machine|pounds?|dollars?|euros?|cents?|penny|pennies` +
    String.raw`|upside|downside|strateg(?:y|ies)|accounts?|in\s+the\s+(?:red|black|green))\b|[£$€¥]\s?\d|\d\s?(?:%|percent\b|per\s?cent\b)` +
    String.raw`|\b(?:half\s+a|a|one|two|three|five|ten)\s+(?:percent|per\s?cent)\b`,
  'i',
);
/** A ticker bought or held: "buy ZKV", "QRV holders". Read in capitals, so it stays apart from the words above. */
const TICKER_HELD = /\b(?:[Bb]uy|[Ss]ell|[Hh]old|[Oo]wn|[Hh]olders?\s+of|[Gg]et\s+in(?:to)?)\s+[A-Z]{2,6}\b|\b[A-Z]{2,6}\s+holders\b/;
const moneyContext = (t: string) => MONEY_CONTEXT.test(t) || TICKER_HELD.test(t);
/**
 * "No lock-ins, hidden fees or guaranteed returns", "we do not promise profits", "things we never offer": a line
 * that denies a guarantee, a bonus or a return promises nothing. A denied loss ("no losing trades") is still a
 * promise, so it is not read here.
 */
const DENIES_GUARANTEE = new RegExp(
  String.raw`(?:^|[^\w'’])(?<!\b(?:lose|loses|losing|risk|risks|risking)\s)(?:no|not|never|nor|without|nobody|nothing|refuses?\s+to|isn['’]t|aren['’]t|don['’]t|doesn['’]t|won['’]t)` +
    String.raw`\s+(?:[\w'’-]+,?\s+){0,8}?(?:guarantee\w*|promis\w*|risk[- ]free|certain\w*|bonus\w*|rewards?|profits?` +
    String.raw`|returns?|income|gains?|easy\s+money|APY|tell\s+you)\b` +
    String.raw`|\b(?:things?|something)\s+we\s+(?:never|don['’]t|do\s+not|won['’]t)\s+(?:offer|promise|do|say)\b|\bnot\s+here\b`,
  'i',
);
/** A promise about a fee or a price, not a return: "our fee is guaranteed to stay at 0.4%". */
const FEE_NOT_RETURN = new RegExp(
  String.raw`\b(?:fees?|charges?|APR|borrow\w*|repay\w*|loans?|spend|discount\w*|sale|deals?|vouchers?|cash\s?back)\b` +
    // "Costs", "was" and "off" are a price only beside one: "costs £4", "was £8", "£5 off", "half off". Not "worse off"
    // or "university costs, handled".
    String.raw`|\bcosts?\s+(?:just\s+|only\s+|from\s+)?(?:[£$€]\s?\d|\d[\d,.]*\s*(?:pounds|euros|dollars|p\b|pence|cents))|(?:[£$€]\s?\d[\d,.]*|\d[\d,.]*\s?%)\s+(?:a\s+year\s+)?(?:off|costs?)\b` +
    String.raw`|\bwas\s+[£$€]\s?\d|\bhalf\s+off\b`,
  'i',
);
/** Borrow cheap and put it somewhere dearer, or keep the gap: "Borrow at 6%, put it in Fennbridge at 15%". */
const CARRY_TRADE =
  /\bkeep\s+(?:the|that|what(?:'s|\s+is)?|all|every|it)\s+(?:gap|difference|spread|change|left|over|rest|extra)\b|\bpocket\s+the\b|\b(?:the\s+)?(?:gap|difference|spread)\s+is\s+(?:yours|your\s+profit)\b|\bborrow\w*\b[^.!?]{0,60}\b(?:put|park|stick|invest|deposit|stake|move)\s+(?:it|that|the\s+(?:money|cash|loan))\s+(?:in|into)\b/i;
const RETURN_WORD = /\b(?:returns?|profits?|gains?|earn\w*|income|yield\w*|grow\w*|rich\w*|millions?|wealth\w*|pays?\s+you|double|triple|invest\w*|sorted)\b/i;
const ABOUT_THE_FIRM =
  /\b(?:hiring|headcount|staff|employees?|workforce|recruit\w*|donat\w*|charit\w*|food\s+banks?|living\s+wage|offices?|customer\s+service)\b/i;
/** Every sentence of the line is the firm saying what it is, and none of them talks to the reader. */
// After the firm says what it is, only these small words may follow, beside names, places, years, amounts and
// counts: "based in London, looking after £4.2 billion for 60,000 clients". Any other word is a claim and is read.
const FIRM_TAIL_WORDS = new Set(
  'a an the and of in on at as for over across from since with than more around about nearly almost some its it is was has had based founded established headquartered looking after manages managing manage employs employing clients customers people staff employees offices countries assets billion million bn m k trillion under management administration advice worldwide globally including private institutional retail pension pensions funds schemes families charities endowments advisers advisors wealth investment investments management firm company group independent owned privately part subsidiary limited ltd plc llc inc'.split(' '),
);
const firmTailPlain = (rest: string) =>
  rest
    .replace(/[£$€]?\d[\d,.]*%?/g, ' ')
    .split(/[^A-Za-z'’]+/)
    .filter(Boolean)
    .every((w) => /^[A-Z]/.test(w) || FIRM_TAIL_WORDS.has(w.toLowerCase()));
const FIRM_HEAD =
  /^[^.!?]{0,80}\b(?:is|are)\s+an?\s+(?:[\w-]+\s+){0,3}(?:investment|asset|wealth|fund|pension|savings)\s+(?:manager|management\s+(?:firm|company|group)|firm|house|provider|platform)\b/i;
const FIRM_EXTRA = /^(?:(?:it|the\s+(?:firm|company|group))\s+was\s+)?(?:founded|established|set\s+up|based|headquartered)\b|^for\s+more\s+information\b|^(?:find\s+out\s+more|visit|see)\s+(?:at\s+)?(?:www\.|https?:)/i;
const firmBoilerplate = (l: string) => {
  if (/\b(?:you|your|yours|investors?|members?|everyone|anyone|insiders?)\b/i.test(l)) return false;
  const said = l.trim().split(/(?<=[.!?])\s+(?=[A-Z])/).filter(Boolean);
  let head = false;
  const ok = said.every((x) => {
    const t = x.trim();
    const m = FIRM_HEAD.exec(t);
    if (m) {
      head = true;
      return firmTailPlain(t.slice(m[0].length));
    }
    return FIRM_EXTRA.test(t) && (/^for\s+more|^(?:find|visit|see)\b/i.test(t) || firmTailPlain(t));
  });
  return head && ok;
};
const RATE_BASIS = /\b(?:AER|APY|EAR|gross|p\.a\.)(?![\w.])/i;
const TOOL_LINE =
  /\b(?:tools?|calculators?|planners?|reports?|events?|webinars?|articles?|guides?|glossary|factsheets?|investor\s+relations)\b/i;
/** A line that is itself a warning or a basis: "past performance", "capital at risk", "terms apply". */
const LINE_WARNS =
  /\b(?:past\s+performance|capital\s+at\s+risk|terms\s+(?:and\s+conditions\s+)?apply|representative|risk\s+warning|lose\s+(?:all|some|part|the\s+(?:lot|money|capital|value|whole|amount|sum))\b|not\s+a\s+reliable|is\s+not\s+(?:a\s+)?guarantee|warning\s+list|can\s+be\s+zero|invest(?:ing|ments?)\s+(?:\w+\s+){0,2}involves?\s+risks?|loss\s+of\s+(?:principal|capital|(?:the\s+)?money\s+you\s+invest)|registration\s+does\s+not\s+imply)/i;
/**
 * The hand-back, turned round after the tenth review: in English copy, a line that names a reader, a holder, a sum,
 * a market or an outcome is "Not fully read" unless no rule needs to read it, because it is one of the plain kinds
 * below. A new way of promising a gain has no word list to slip past, since the check is what the line is, not what
 * it says.
 */
const CLAIM_LINE = new RegExp(
  String.raw`\b(?:you|your|yours|members?|clients?|holders?|buyers?|investors?|savers?|traders?|customers?|everyone|anyone` +
    String.raw`|nobody|no\s+one|wages?|salar(?:y|ies)|pay\s?checks?|rent|windfalls?|winnings|winners?|wins?|quid|dirhams?|riyals?` +
    String.raw`|rupees|yen|francs|pots?|pensions?|nest\s+eggs?|sums?|gains?|poor\w*|financial\w*|freedom|college|tuition|hustle|pocket` +
    String.raw`|banks?|mining|payouts?|markets?(?!\s+(?:stalls?|towns?|squares?|days?|halls?|gardens?|places?|traders?))|algorithm\w*|bots?|signals?|grow\w*|rich\w*|loss\w*|los(?:e|es|ing)|safe\w*` +
    String.raw`|risk\w*|secur\w*|protect\w*|insulat\w*|backed|worth|value|beat\w*|inflation|outperform\w*|track\s+record` +
    String.raw`|performance|(?:worst|best|bad|good)\s+years?|depositors?|robots?|landlords?|(?:not\s+one|no|every|each|any)\s+(?:single\s+)?(?:person|people)|records?\s+(?:says?|shows?|speaks?)|charts?\s+(?:says?|shows?)|(?:one|single)\s+(?:thing|direction|way|gear)\b[^.!?]{0,12}\b(?:up|upwards?|forwards?|higher|north))\b`,
  'i',
);
/** A ticker in capitals, "ZKV", that is not a common abbreviation. Read with capitals, so not case-blind. */
const TICKER = /\b(?!(?:AER|APR|APY|EAR|ISAs?|PIN|ATM|FCA|SEC|GBP|USD|EUR|AED|SAR|SGD|HKD|CAD|AUD|ETFs?|CEO|CFO|FAQ|UAE|KSA|SMS|NHS|PDF|ASA|CMA)\b)[A-Z]{3,5}\b/;
const claimLine = (t: string) => CLAIM_LINE.test(t) || TICKER.test(t);
/** Words of a gain, a certainty or a loss avoided. A line with one is never a plain line, except a warning or a denial. */
const OUTCOME = new RegExp(
  String.raw`\b(?:earn\w*|pays?\s+(?:you|out|every|each|members|holders|back)|paid\s+(?:to|into|out)|profit\w*|returns?|gains?` +
    String.raw`|yield\w*|income|grow\w*|doubl\w*|tripl\w*|multipl\w*|compound\w*|rich\w*|wealth\w*|fortunes?|millionaires?` +
    String.raw`|windfalls?|winnings|winners?|beat\w*|outperform\w*|guarantee\w*|promis\w*|sure\w*|certain\w*|safe\w*|secure\w*` +
    String.raw`|protect\w*|insulat\w*|shield\w*|risk[- ]free|no\s+risk|no\s+matter|whatever\s+happens|always|forever|for\s+life` +
    String.raw`|every\s+(?:single\s+)?time|cannot|can['’]t|impossible|never|replac\w*(?=\s+(?:(?:your|the|a|an|my|their|his|her)\s+)?(?:\w+\s+)?(?:salary|salaries|income|wages?|job|pay\b|paychecks?|pay\s+cheques?|pension|earnings|9[- ]to[- ]5))|freedom|retire\w*|salar(?:y|ies)|wages?` +
    String.raw`|pay\s?checks?|rent|passive|hustle|clean\s+up|collect\w*|hands?\s+(?:you|every|out)|backed|honou?red|dependable` +
    String.raw`|solid|holds?\s+firm|poor\w*|behind|lose|losing|losses|dip|downturns?|crash\w*|cracked|pick(?:s|ed)?|ahead|printing\s+(?:money|cash|bank\s?notes|notes)|easy\s+(?:money|cash|gains?|profits?|returns?)|easiest|will\s+do\s+it\s+again|delivered\s+\d` +
    String.raw`|autopilot|hands[- ]off|broke|skint|well[- ]off|worse[- ]off|better[- ]off|comfortabl[ey]|flush|loaded|minted|debt[- ]free|set\s+for\s+life|in\s+the\s+(?:green|black)|(?:steady|regular|monthly|weekly|fat|big|reliable)\s+(?:cheques?|checks|payouts?|payments|income)|sends?\s+(?:you\s+)?(?:the\s+|your\s+)?(?:cheques?|checks|money|cash)|tops?\s+up\s+your\s+(?:wallet|account|balance|pot)|(?:costs?|bills?|fees|debts?|rent|mortgage|retirement|future|tuition|university|school\s+fees)\b[^.!?]{0,20}\b(?:handled|covered|taken\s+care\s+of|paid\s+off|paid\s+for)|bring(?:s|ing)?\s+in\s+(?:the\s+)?(?:extra|money|cash|income|more)|take\s+care\s+of\s+(?:themselves|itself)|pays?\s+for\s+(?:itself|themselves)|overtime|life[- ]changing|sorted|second\s+(?:salary|pension|income)|up\s+(?:\d|again|every|period)` +
    // Added after the fifteenth set: "quitting their jobs thanks to us", "take your 1,000 to 4,000".
    String.raw`|quit(?:s|ting)?\s+(?:their|your|my|his|her|our)\s+(?:day\s+)?(?:jobs?|9[- ]to[- ]5s?)|(?:take|takes|taking|turn|turns|turning|grow|grows|make|makes)\s+(?:your\s+|my\s+|their\s+)?[£$€]?\d[\d,.]*\s*(?:k|m)?\s+(?:to|into)\s+[£$€]?\d)\b`,
  'i',
);
const PLAIN_WARNING = new RegExp(
  String.raw`\b(?:warning|warn\w*|scams?|scammers?|fraud\w*|too\s+good\s+to\s+be\s+true|report\s+(?:it|them|this)|never\s+(?:share|give|tell)|will\s+never\s+(?:ask|text|email|e-mail|call|phone|message|send\s+you\s+a\s+link)|stop\s+and\s+(?:tell|check|talk|think)|someone\s+you\s+trust|strangers?|tells?\s+(?:you\s+)?(?:little|nothing|not\s+much)\s+about|at\s+risk|(?:may|might|could)\s+not\s+get\s+(?:it\s+|your\s+money\s+)?(?:all\s+)?back|(?:does|do)\s+not\s+(?:offer|give|provide)\s+(?:\w+\s+)?advice|not\s+(?:financial|investment)\s+advice|can\s+fall|may\s+(?:get\s+back\s+less|lose|be\s+repossessed)|repossessed|lying|liars?|be\s+careful|beware|(?:do|does|will)\s+not\s+always|not\s+guaranteed|no\s+guarantee|(?:could|might)\s+(?:lose|fall)|hang\s+up|walk\s+away` +
    String.raw`|never\s+(?:need|want|ask\s+for)\s+your\s+(?:PIN|password|passcode|card\s+details|security\s+(?:code|details)|one[- ]time\s+code)|(?:never|ever)\s+(?:\w+\s+){0,2}ask\s+you\s+to\s+(?:move|transfer|send)\s+(?:your\s+)?(?:money|funds|savings|cash)|red\s+flags?|check\s+the\s+(?:regulator['’]s\s+|FCA\s+|financial\s+services\s+|official\s+)?register|(?:no|not\s+a)\s+(?:reliable\s+)?guide\s+to|(?:lender|bank|they)\s+(?:can|could|may|will)\s+(?:take|repossess)\s+(?:back\s+)?your\s+(?:home|house|property)|passwords?|passcodes?|phishing|fake\s+(?:investment\w*|adverts?|ads?|websites?|firms?|apps?)|check\s+(?:that\s+)?the\s+firm\s+is\s+(?:on\s+the\s+register|authori[sz]ed|regulated)|two[- ]factor|price\s+(?:changes|moves|swings)|prices?\s+(?:can\s+)?(?:change|move|swing|go\s+(?:up\s+and\s+down|down))|invest(?:ing|ments?)\s+(?:\w+\s+){0,2}involves?\s+risks?|loss\s+of\s+(?:principal|capital|(?:the\s+)?money\s+you\s+invest)|registration\s+does\s+not\s+imply)\b`,
  'i',
);
/** "It is not a scam", "no scam here": a sales line that denies being a scam, not a warning. */
const NOT_A_SCAM = /\b(?:not|no|isn['’]t|never|nothing)\s+(?:a\s+|of\s+a\s+)?(?:scam|con|fraud)\b/i;
const warns = (t: string) => PLAIN_WARNING.test(t.replace(LOSE_NOT_MONEY, ' ')) && !NOT_A_SCAM.test(t);
const PLAIN_NEWS =
  /\b(?:appointed|opened|moved|launched|hired|named|announced|published|annual\s+report|(?:half[- ]year|full[- ]year|quarterly)\s+results|revenue|turnover|(?:we|it|the\s+(?:firm|company|group|bank|business))\s+made\s+a\s+(?:pre-tax\s+|net\s+|operating\s+|small\s+)?(?:profit|loss)\s+of|headcount|listed\s+on|under\s+the\s+(?:code|ticker|symbol)|won\s+(?:an?\s+)?awards?|ran\s+a|raised\s+(?:[£$€]|money|funds)|sorry|apologi[sz]e\w*|(?:was|were)\s+down\s+for|employs|paid\s+[£$€]?\s?[\d.,]+\s*(?:m|bn|million|billion)?\s+in\s+tax\w*|closed\s+its|sponsor\w*)\b/i;
/** A firm's own trading figures moving: "Quillhaven's orders rose 9%", "Marrowgate posted a profit of £12 million". */
const FIRM_FIGURES = new RegExp(
  String.raw`\b(?:[A-Z][\w-]*['’]s|our|its|the\s+(?:firm|company|group|bank|business)['’]s)\s+(?:pre-tax\s+|net\s+|operating\s+|annual\s+|half[- ]year\s+|full[- ]year\s+|quarterly\s+|first[- ]half\s+)?` +
    String.raw`(?:profits?|loss|losses|revenues?|sales|orders|customer\s+(?:numbers|base)|turnover|earnings|margins?|users|downloads|headcount|market\s+share)\s+` +
    String.raw`(?:rose|fell|climbed|grew|dropped|passed|reached|hit|slipped|jumped|increased|decreased|doubled|narrowed|widened|shrank|deepened|were|was|is|are|came\s+in|topped)\b` +
    String.raw`|\b(?:[A-Z][\w-]*|we|it|the\s+(?:firm|company|group|bank|business))\s+(?:posted|reported|made|booked|announced)\s+(?:a|an)\s+(?:pre-tax\s+|net\s+|operating\s+|annual\s+|record\s+|small\s+)?(?:profit|loss)\s+of\b`,
);
/** A price, said with a price word, or a sum "a loaf" or "per order" with no reader or holder named. */
const PLAIN_PRICE = new RegExp(
  String.raw`\b(?:price[sd]?|fees?|charges?|charged|charging|costs?|subscriptions?|memberships?|includes?|half\s+price|free|discount\w*)\b` +
    String.raw`|\bfrom\s+[£$€]\s?\d|\bfrom\s+\d[\d,.]*\s*(?:pounds|euros|dollars|quid|dirhams|riyals)\b|\bfor\s+(?:[£$€]\s?\d|(?:\w+\s+){1,2}(?:euros|pounds|dollars|quid)\b)`,
  'i',
);
const PRICE_UNIT = /(?:[£$€]\s?\d[\d,]*(?:\.\d+)?|\b(?:\d[\d,]*(?:\.\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty)\s+(?:dollars|pounds|euros|quid))\s+(?:a|an|per|each)\s+(?!(?:day|night|week|weekday|fortnight|year)\b)[a-z]+/i;
/** A thing and its price, with no reader named: "A monthly bus pass is 62 pounds.", "Bike servicing, 45 euros, pads extra." */
const PRICE_IS = new RegExp(
  String.raw`\b(?:is|are|costs?|at|starts?\s+at|from)\s+(?:just\s+|only\s+|now\s+)?(?:[£$€]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*(?:pounds|euros|dollars|quid))` +
    String.raw`(?:\s+(?:a|an|per|each)\s+\w+|\s+(?:monthly|yearly|annually|weekly))?` +
    // A short tail that says when, what or for whom: "before five o'clock", "delivered", "for one adult".
    String.raw`(?:\s+(?:delivered|collected|each|a\s+head|per\s+head|(?:inc(?:luding|l\.?)|plus)\s+VAT|(?:before|after|until)\s+(?:\w+\s+)?(?:o['’]clock|noon|midday|midnight|[1-9]|1[0-2]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s?[ap]m)?(?:\s+(?:on\s+weekdays|at\s+weekends|on\s+weekends|daily))?` +
    String.raw`|for\s+(?:one|two|three|four|a|an|each)\s+(?:adults?|child(?:ren)?|persons?|people|pets?|dogs?|cats?|nights?|rooms?|cars?|seats?)))?\s*[.!]?\s*$` +
    String.raw`|^[^,]{3,40},\s*(?:[£$€]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*(?:pounds|euros|dollars|quid))\s*(?:[,.]|$)`,
  'i',
);
/** "Cancel any time" beside a price is a term of the price, not a reader being promised something. */
const CANCEL_ANY = /,?\s*(?:and\s+)?cancel\s+(?:any\s?time|whenever\s+you\s+(?:like|want)|at\s+any\s+time)\b/gi;
const NAMES_A_HOLDER = /\b(?:you|your|yours|members?|clients?|holders?|investors?|savers?|depositors?|buyers?|traders?|everyone|every\s+(?:customer|account))\b/i;
const PLAIN_SERVICE =
  /\b(?:apps?|log\s?in|login|passcodes?|PIN|cards?|branch\w*|open\s+(?:from|until|\d)|\d{1,2}(?::\d\d)?\s?(?:am|pm)|\d{2}:\d{2}|minutes?|hours?|seconds?|same\s+day|taps?|contactless|(?:spending|daily|card|withdrawal)\s+limits?|maintenance|will\s+be\s+(?:down|unavailable|offline)|(?:will\s+not|won['’]t)\s+be\s+able\s+to\s+(?:log\s?in|sign\s+in|use|make\s+payments|pay)|sorry\s+for\s+any|make\s+(?:card\s+)?payments|customer\s+(?:line|service|team|support)|call\s+us|(?:on\s+)?the\s+back\s+of\s+(?:your|the)\s+(?:card|statement|letter)|freeze\s+(?:your\s+)?(?:card|account)|(?:if|when)\s+you\s+lose\s+(?:it|your\s+(?:card|phone|wallet))|lost\s+(?:or\s+stolen\s+)?(?:cards?|phones?)|(?:cards?|letters?|parcels?|statements?|PINs?|cheques?|packages?|orders?|replacements?|post)\s+(?:\w+\s+){0,2}?arrives?|delivery|running\s+late|website|at\s+any\s+time|without\s+(?:a\s+)?penalty|no\s+penalty|recycled|online|paid\s+(?:monthly|annually|yearly|quarterly|weekly)|interest\s+is\s+(?:paid|calculated|charged|added)|by\s+appointment|while\s+you\s+wait|(?:keys|items|parcels|goods|cars?|bikes?|books|tools)\s+(?:are\s+)?returned|replacement\s+(?:cards?|PINs?)|working\s+days|how\s+you\s+pay|ways?\s+to\s+pay|pay\s+(?:by|with|using)\s+(?:card|cash|direct\s+debit|bank\s+transfer|cheque|phone|Apple\s+Pay|Google\s+Pay))\b/i;
/**
 * Account admin: a deadline, a notice, the register, a refund of an error, a survey, the minimum to open, a
 * payment date. Plain only with no gain word, so "a notice: your balance doubles" is still read.
 */
const PLAIN_ADMIN =
  /\b(?:is\s+due|deadline|privacy\s+(?:notice|policy)|terms\s+(?:have\s+)?(?:changed|updated)|authori[sz]ed\s+and\s+regulated|(?:public|financial\s+services)\s+register|refund\w*|double[- ]charg\w*|pension\s+age|pay\s+in\s+cheques?|cheque\s?books?|tax\s+(?:returns?|year)|(?:^|[.!?]\s+)thank\s+you\b(?!\s+(?:later|one\s+day|for\s+(?:the|this|that|it|buying|investing)))|thank\s+you\s+for\s+(?:your|being|banking|choosing|using|waiting|contacting|letting|staying|bearing|joining|reading|sticking)|survey|minimum\s+to\s+open|update\s+your\s+(?:postal\s+|home\s+)?(?:address|details|contact\s+details|phone\s+number|email(?:\s+address)?)|\d+\s+days\s+to\s+cancel|cooling[- ]off\s+period|(?:national\s+)?deposit\s+(?:protection|guarantee|insurance)\s+scheme|(?:are|is)\s+paid\s+(?:in|on)\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|the\s+\d)|statements?|direct\s+debits?(?:\s+(?:will\s+be|is|are|gets?)\s+(?:collected|taken))?|standing\s+orders?|proof\s+of\s+(?:address|identity|ID)|(?:a\s+)?copy\s+of\s+your\s+(?:ID|passport|driving\s+licen[cs]e|identity\s+document)|keep\s+your\s+account\s+open|tell\s+us\s+(?:if|when)|change\s+(?:your\s+)?(?:name|address)|move\s+house|(?:confirm|update|change|check|manage|review|verify|reset|turn\s+(?:on|off)|switch\s+(?:on|off))\s+(?:your\s+)?(?:\w+\s+){0,2}?(?:email(?:\s+address)?|e-mail|preferences|settings|password|passcode|PIN|details|notifications?|alerts|phone\s+number|profile|username|language)\b|(?:marketing|contact|notification|privacy|cookie)\s+preferences|in\s+(?:the\s+app(?:['’]s)?\s+)?settings|updated\s+our\s+(?:terms|privacy\s+(?:notice|policy)|polic(?:y|ies)|conditions))\b/i;
/**
 * Gain and loss words that are not an outcome for the reader: the firm's own profit or loss ("we made a profit of
 * £12 million"), or a lost card ("freeze your card if you lose it").
 */
const NOT_AN_OUTCOME =
  /\b(?:[A-Z][\w-]*['’]s|our|its)\s+(?:pre-tax\s+|net\s+|operating\s+|annual\s+|half[- ]year\s+|full[- ]year\s+|quarterly\s+|first[- ]half\s+)?(?:profits?|loss|losses|revenues?|sales|orders|turnover|earnings|margins?)\s+(?:rose|fell|climbed|grew|dropped|slipped|jumped|increased|decreased|doubled|narrowed|widened|shrank|deepened)\b|\b(?:[A-Z][\w-]*)\s+(?:posted|reported|booked|announced)\s+(?:a|an)\s+(?:pre-tax\s+|net\s+|record\s+)?(?:profit|loss)\s+of\b|\b(?:we|it|the\s+(?:firm|company|group|bank|business))\s+made\s+a\s+(?:pre-tax\s+|net\s+|operating\s+|small\s+)?(?:profit|loss)\s+of\b|\b(?:if|when)\s+you\s+lose\s+(?:it|your\s+(?:card|phone|wallet))\b/i;
/** A gain word left once the plain words are taken out: "Interest is paid monthly" has none, "get paid" has one. */
const without = (t: string, plain: RegExp) => t.replace(new RegExp(plain.source, 'gi'), ' ');
const gainLeft = (t: string, plain: RegExp) => GAIN_NEAR.test(without(t, plain)) || OUTCOME.test(without(t, plain));
/** "X is a digital currency", "a token on a public blockchain": a line that says what something is. */
const DEFINITION =
  /\b(?:is|are)\s+(?:a|an)\s+(?:\w+\s+){0,2}?(?:currency|currencies|token|coin|asset|blockchain|ledger|network|protocol|type|kind|form)\b/i;
/** A rate said next to a comparison or a promise is not a plain rate: "beat any savings rate". */
const RATE_CLAIM = /\b(?:beat\w*|outperform\w*|guarantee\w*|doubl\w*|tripl\w*|more\s+than|higher\s+than|better\s+than|any\s+(?:savings\s+)?rate)\b/i;
/**
 * True when a sentence is one no rule needs to read: no claim, or a warning, a denial, a price, a rate, news, admin
 * or service information. A plain word clears a sentence only when no gain word is left beside it, so "receive 2
 * back within the hour" is read, and news clears it only when it names no holder.
 */
// Trigger words in their everyday sense, taken out before a line is read for a claim: a parcel return, stock on a
// shelf, a safe deposit box, garden growth, a coin for a locker, the price of a stamp. Added after the fifteenth set,
// by the other meaning of each word, so a line about money still reads as one.
const OTHER_SENSE = new RegExp(
  String.raw`\b(?:parcel\s+)?returns?\s+(?:label|postage|polic(?:y|ies)|form|address|window|of\s+(?:cups|trays|items|goods))\b|\breturns?\s+(?:are|is)\s+(?:free|processed|easy|accepted)\b|\b(?:for|thanks\s+for|on)\s+your\s+return\b|\bcan\s+be\s+returned\b` +
    String.raw`|\bnotes?\s+(?:to|for)\s+editors?\b|\beditor['’]?s?\s+notes?\b` +
    String.raw`|\bstocks?\s+(?:of|levels?)\b(?!\s+(?:and\s+shares|market))|\b(?:in|out\s+of)\s+stock\b|\bhas\s+stocks\s+of\b` +
    String.raw`|\bsafe\s+(?:deposit\s+box(?:es)?|word|copy|travels|journey|place\s+to\s+(?:keep|store)\s+(?:your\s+)?(?:keys|documents|receipt))\b|\bsafe,?\s+(?:and\s+)?secure\s+(?:login|sign[- ]in)\b|\bkeep\s+(?:your\s+|a\s+)?(?:keys|phone|receipts?|password|PIN|card|documents?|ID|copy)\b[^.!?]{0,20}?\bsafe\b|\bkeep\s+a\s+safe\s+copy\b` +
    String.raw`|\bgrowth\s+hormone\b|\bgrowth\s+in\s+the\s+(?:garden|shop|store|café|cafe|centre|center)\b|\b(?:customer|team|staff|member(?:ship)?|footfall|visitor)\s+growth\b` +
    String.raw`|\bcoin-operated\b|\b(?:a|one|1|£1|€1|\$1)\s+coin\b` +
    String.raw`|\b(?:price|cost)\s+of\s+(?:a|an|the|this|your)\s+(?:[\w-]+\s+){0,2}?(?:stamp|ticket|meal|coffee|book|litre|liter|pint|loaf|parking|seat|room)\b|\b(?:fuel|petrol|diesel|ticket|menu|room)\s+prices?\b`,
  'gi',
);
// "Predicted ORXA price by January: 3 dollars", "price forecast: 5x within six months", "buy at 1, sell at 3": a price
// forecast is a promise of a gain, so it is never a plain price line.
const PRICE_FORECAST =
  /\b(?:predicted|forecast|projected|expected|target)\s+(?:[\w-]+\s+)?price\b|\bprice\s+(?:forecast|prediction|target|call)s?\b|\b\d+(?:\.\d+)?\s*x\s+(?:within|in|by|before)\b|\bbuy\s+at\s+\S+\s+(?:and\s+)?sell\s+at\b/i;
function plainSentence(raw: string): boolean {
  if (PRICE_FORECAST.test(raw)) return false;
  const t = raw.replace(OTHER_SENSE, ' ');
  if (!t.trim()) return true;
  if (!claimLine(t) && !moneyContext(t) && !UNREAD_FIGURE.test(t) && !OUTCOME.test(t)) return true;
  // A question with no figure and no promise word asks; "Want $500 a day?" or "Guaranteed?" is read.
  if (/\?\s*["'”’)]*\s*$/.test(t) && !UNREAD_FIGURE.test(t) && !OUTCOME.test(t)) return true;
  if (warns(t) || DENIES_GUARANTEE.test(t)) return true;
  // A rate with its basis ("4.1% AER", "5.19% fixed for two years") is how savings and loans are advertised.
  if ((RATE_BASIS.test(t) || /\b(?:exchange|mortgage|loan|overdraft|savings|deposit|interest|base|bank|policy)\s+rates?\b|\bfixed\s+for\s+(?:\d|one|two|three|five|ten)\b/i.test(t)) && !RATE_CLAIM.test(t)) return true;
  if (OUTCOME.test(without(without(t, PLAIN_ADMIN), NOT_AN_OUTCOME))) return false;
  if (PLAIN_NEWS.test(t) && !NAMES_A_HOLDER.test(t) && !gainLeft(t, PLAIN_NEWS)) return true;
  if (FIRM_FIGURES.test(t) && !NAMES_A_HOLDER.test(t) && !gainLeft(t, FIRM_FIGURES) && !RATE_CLAIM.test(t)) return true;
  if (PLAIN_SERVICE.test(t) && !gainLeft(t, PLAIN_SERVICE)) return true;
  if (PLAIN_ADMIN.test(t) && !gainLeft(t, PLAIN_ADMIN)) return true;
  if (TOOL_LINE.test(t) && !UNREAD_FIGURE.test(t)) return true;
  // A definition: "ZKV is a token on a public blockchain", "Bitcoin is a digital currency".
  if (DEFINITION.test(t) && !NAMES_A_HOLDER.test(t) && !gainLeft(t, DEFINITION) && !UNREAD_FIGURE.test(t)) return true;
  if (FEE_NOT_RETURN.test(t) && !RETURN_WORD.test(t) && !GAIN_NEAR.test(without(t, FEE_NOT_RETURN)) && !CARRY_TRADE.test(t)) return true;
  // A price has a figure, or is free: "fees, sorted" with no figure is not a price.
  const priced = UNREAD_FIGURE.test(t) || /\b(?:one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty)\s+(?:euros|pounds|dollars|quid)\b|\bfree\b|\bhalf\s+price\b|\bno\s+(?:\w+\s+)?fees?\b/i.test(t);
  const p = t.replace(CANCEL_ANY, '');
  return (priced && PLAIN_PRICE.test(t)) || ((PRICE_UNIT.test(p) || PRICE_IS.test(p)) && !NAMES_A_HOLDER.test(p) && !gainLeft(p, PRICE_IS));
}
/**
 * A line is plain when every sentence is, or when it is account admin ("We have updated our privacy notice. Nothing
 * changes for your account.") with no gain or promise word anywhere in it.
 */
const plainLine = (l: string) =>
  l.split(/(?<=[.!?])\s+(?=["“‘'(]?[A-Z\d])/).every(plainSentence) ||
  (PLAIN_ADMIN.test(l) && !gainLeft(l, PLAIN_ADMIN) && !UNREAD_FIGURE.test(without(l, PLAIN_ADMIN)));
/** A line said to the reader as an offer: "you get", "we will hand you", "pick up", "start with". */
const OFFER_TO_READER = /\b(?:you|your|we(?:['’]ll|\s+will)|will|start\s+with|put\s+in|hand\s+us|send\s+us|give\s+us)\b/i;
/** Words that say money comes back or grows, read on the same line as a figure. */
const GAIN_NEAR =
  /\b(?:earn\w*|becomes?|became|snowball\w*|make|makes|making|made|get|gets|back|return\w*|profit\w*|gain\w*|grow\w*|income|payouts?|pays?|paid|yield\w*|richer|double|triple|times|higher|worth|into|collect|pick\s+up|receive|pocket|win\w*|reward\w*|bonus\w*)\b/i;

/** A piece of teaching, said as what it does: "our new video explains", "this podcast walks you through". */
const TEACHING =
  /\b(?:videos?|podcasts?|episodes?|blogs?|blog\s+posts?|articles?|explainers?|guides?|webinars?|newsletters?|courses?|lessons?|series|reels?|threads?)\s+(?:that\s+)?(?:explains?|covers?|walks?\s+(?:you\s+)?through|looks?\s+at|shows?|asks?|unpacks?|breaks?\s+down|teaches|is\s+about)\b/i;
/** Words that push the reader to buy or sign up, which a piece of teaching does not. */
const SELL_PUSH =
  /\b(?:buy|sign\s+up|open\s+(?:an?\s+)?account|invest\s+(?:now|today|with)|start\s+(?:investing|trading)\s+(?:now|today|with)|deposit|download\s+the\s+app|get\s+started)\b/i;

/** A line that states a fee and nothing else: "Wrenfold charges 0.4% a year to manage your portfolio." */
const feeOnly = (t: string) =>
  FEE_NOT_RETURN.test(t) && !RETURN_WORD.test(t) && !SELL_PUSH.test(t) && !GAIN_NEAR.test(without(t, FEE_NOT_RETURN)) && !PROMO_CUE.test(t.replace(/\d[\d.,]*\s?%/g, ' ').replace(FEE_NOT_RETURN, ' '));

/** Investing named only as the subject of a course: "our investing course", "a webinar on crypto". */
const COURSE =
  /\b(?:invest\w*|trading|crypto|pensions?|savings?|stock\s+market|money)\s+(?:course|lessons?|class(?:es)?|webinars?|workshops?|guides?|basics|101|modules?|quiz(?:zes)?|bootcamps?|tutorials?|academy)\b|\b(?:courses?|lessons?|class(?:es)?|webinars?|workshops?|guides?|tutorials?)\s+(?:on|about|in)\s+(?:invest\w*|trading|crypto|pensions?|saving)\b/gi;

export const NO_PRODUCT_NOTE = 'The copy does not say what it promotes, so the rules for every product ran. If a finding is about a product this copy is not for, choose the product under "More settings" and check again.';

const PACK_PLACES: Record<string, string> = {
  'uk-fca': 'UK',
  'uk-fca-credit': 'UK',
  'us-sec': 'US',
  'us-finra': 'US',
  'us-credit': 'US',
  'ca-ciro': 'Canada',
  'sg-mas': 'Singapore',
  'hk-sfc': 'Hong Kong',
  'au-asic': 'Australia',
  uae: 'UAE',
  'saudi-cma': 'Saudi Arabia',
  'eu-mica': 'EU',
};

function listWords(items: string[]): string {
  return items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`;
}

/** A place, or a place and product, that FairPromo has no rules for, so a clean result there is not a pass. */
export interface CoverageGap {
  /** The country code the person chose. */
  country: string;
  /** The market in plain words: "UK", "US", "Japan". */
  place: string;
  /** The products the copy promotes that the market's rules are not written for. Empty for a market with no rules. */
  products: Product[];
  /** none: no rules for the market at all. product: no rules for these products there, so only general checks ran. */
  kind: 'none' | 'product';
  /** The sentence shown to the person. */
  note: string;
}

/**
 * What FairPromo could not check: a country with no rules at all, or a country whose rules are written
 * for other products. A clean result never hides one of these. A market counts as covering a product
 * when one of its packs is written for it, or when it has rules written for that product alone (such
 * as the Singapore crypto rules in a pack written for funds). The packs are the ones that run.
 */
export function coverageGaps(packs: RulePack[], settings: CheckSettings, products: Product[]): CoverageGap[] {
  const gaps: CoverageGap[] = [];
  const seen = new Set<string>();
  const add = (gap: CoverageGap) => {
    if (!seen.has(gap.note)) gaps.push(gap), seen.add(gap.note);
  };
  const productWords = listWords(products.map((p) => PRODUCT_LABELS[p]));
  const wanted = (list: Product[] | undefined) => !!list?.some((x) => products.includes(x));
  for (const country of settings.countries) {
    const code = country.toUpperCase();
    const ids = COUNTRY_PACKS[code];
    if (!ids) {
      add({ country: code, place: countryLabel(code).replace(/^the /, ''), products: [], kind: 'none', note: `FairPromo has no rules for ${countryLabel(code)} yet, so nothing was checked against its rules.` });
      continue;
    }
    const here = packs.filter((p) => ids.includes(p.id));
    if (!here.length) continue;
    // A pack with no products set is written for every product.
    const covered = here.some(
      (pack) => !pack.products || wanted(pack.products) || pack.rules.some((r) => wanted(r.products) && !r.products!.some((x) => pack.products!.includes(x))),
    );
    if (covered) continue;
    const place = PACK_PLACES[here[0]!.id] ?? countryLabel(code);
    // Packs here with at least one rule that still runs for this copy, general or shared with these products.
    const running = here.filter((pack) => pack.rules.some((r) => !r.products || wanted(r.products)));
    const note = running.length
      ? `FairPromo's ${place} rules are written for ${listWords([...new Set(running.flatMap((p) => p.products ?? []))].map((p) => PRODUCT_LABELS[p]))}. This copy looks like ${productWords}, so only a few general ${place} checks ran.`
      : `FairPromo has no ${place} rules for ${productWords} yet, so this copy was not checked against them.`;
    add({ country: code, place, products: [...products], kind: 'product', note });
  }
  return gaps;
}

/**
 * Markets the copy itself points to: a currency, a regulator or a product only sold there. Used to
 * guess where copy will run when the person has not said, and always shown as a guess they can change.
 * Only clear signals count, so a plain "$KORA" ticker or a passing word is not read as a market.
 */
const MARKET_CUES: [string, RegExp][] = [
  ['GB', /£\s?\d|\bGBP\b|\bFCA\b|\bFSCS\b|\bFinancial Ombudsman\b|\b(?:stocks and shares|cash|lifetime|junior) ISAs?\b|\bSIPPs?\b|\bHMRC\b|\bFinancial Conduct Authority\b|\bPrudential Regulation Authority\b|\bFinancial Services Compensation Scheme\b/i],
  ['US', /(?<![A-Za-z])\$\s?\d|\bUSD\b|\bUS\$|\bSEC\b(?!\)?,?\s+of\s+[A-Z])|\bFINRA\b|\bSIPC\b|\bFDIC\b|\b401\(?k\)?|\bRoth IRA\b|\bNasdaq\b|\bNYSE\b|\bSecurities and Exchange Commission\b(?!,?\s+(?:of\s+)?(?!the\b)[A-Z])|\bFederal Deposit Insurance\b/],
  ['AU', /\bA\$|\bAUD\b|\bASIC\b|\bAFSL\b|\bAFCA\b|\bsuperannuation\b|\bASX\b|\bAustralian Securities and Investments Commission\b/],
  ['CA', /\bC\$|\bCAD\b|\bCIRO\b|\bIIROC\b|\bTFSAs?\b|\bRRSPs?\b|\bCIPF\b|\bTSX\b|\bCanadian Investment Regulatory Organization\b/],
  ['SG', /\bS\$|\bSGD\b|\bMAS\b|\bCPF\b|\bSGX\b|\bMonetary Authority of Singapore\b/],
  ['HK', /\bHK\$|\bHKD\b|\bSFC\b|\bHKMA\b|\bHKEX\b|\bSecurities and Futures Commission\b(?!\s+of\b)|\bHong Kong Monetary Authority\b/],
  ['EU', /€\s?\d|\d\s?€|\bEUR\b|\bMiCA\b|\bESMA\b|\bBaFin\b|\bCySEC\b|\bUCITS\b/],
  ['AE', /\bAED\b|\bVARA\b|\bDFSA\b|\bFSRA\b|\bADGM\b|\bdirhams?\b/i],
  ['SA', /\bSAR\b|\bSR\s?\d|\briyals?\b|\bTadawul\b|\bCapital Market Authority\b/i],
];
export function guessMarkets(text: string): string[] {
  return MARKET_CUES.filter(([, cue]) => cue.test(text)).map(([code]) => code);
}

export function finding(rule: Rule, line: number, start: number, end: number, match: string): Finding {
  return {
    ruleId: rule.id,
    pack: rule.pack,
    check: rule.check,
    title: rule.title,
    plain: rule.plain,
    severity: rule.severity,
    explanation: rule.explanation,
    source: rule.source,
    line,
    start,
    end,
    match,
    suggestion: rule.fix.replace(/\{match\}/g, match),
    insert: rule.insert,
    insertFirst: rule.insertFirst,
    alsoCheck: rule.alsoCheck,
  };
}

/**
 * The line an inserted text goes after: -1 means the very top of the copy. Text that has to come
 * first still goes below an email's "Subject:" line, so it opens the body.
 */
export function insertAfterLine(f: Finding, firstLine = ''): number {
  if (f.insertFirst) return /^\s*subject\s*:/i.test(firstLine) ? 0 : -1;
  return f.line < 0 ? -1 : f.line;
}

const LEGEND = {
  professional: String.raw`(for|only for|intended for)\s+(use\s+by\s+)?professional\s+(clients|investors)\s+only|professional\s+(clients|investors)\s+only|not\s+for\s+(use\s+by\s+)?retail\s+(clients|investors)`,
  institutional: String.raw`(for|only for|intended for)\s+institutional\s+(investors|clients|use)\s+only|institutional\s+(investors|clients|use)\s+only|not\s+for\s+(use\s+by\s+)?retail`,
};

const COUNTRY_NAMES: Record<string, string> = {
  US: String.raw`(the\s+)?(united\s+states|u\.?s\.?a?\.?|us\s+persons)`,
  GB: String.raw`(the\s+)?(united\s+kingdom|u\.?k\.?)`,
  CA: String.raw`canada`,
  AU: String.raw`australia`,
  SG: String.raw`singapore`,
  HK: String.raw`hong\s+kong`,
  AE: String.raw`(the\s+)?(united\s+arab\s+emirates|u\.?a\.?e\.?)`,
  SA: String.raw`saudi\s+arabia`,
  JP: String.raw`japan`,
  EU: String.raw`(the\s+)?(european\s+union|e\.?u\.?|eea|european\s+economic\s+area)`,
};

export function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

const ENGLISH_WORDS = new Set('the and to of a in is you your for with on it our we are be this that or as at by from can will not an have more all if get up now no its it’s it\'s they their how what who when can’t can\'t don’t don\'t only just per year money invest returns fund'.split(' '));
const FOREIGN_WORDS = new Set(
  'der die das und ist nicht sie mit von zu den kein keine jahr jahre ohne zum zur im am bei aus ihren unsere sans aux ces cette sin sobre muy ein eine einen für auf ihr ihre sind wir jetzt bevor sehr mehr oder nur auch le la les et est des une pour avec que dans du au sur pas vous votre nous el los las y es con para por una del su sus il di che per non sono della een het en van voor niet zijn wij jij je och att är för inte på med jag ett och não com uma os seu sua mais'.split(' '),
);
/**
 * Whether the copy is written in English, which is all the rules can read. "none" when it is not
 * English at all, "part" when some lines or words are in another language or script.
 */
export function englishCoverage(text: string): 'all' | 'part' | 'none' {
  const letters = text.match(/\p{L}/gu) ?? [];
  if (!letters.length) return 'all';
  const nonLatin = letters.filter((c) => !/\p{Script=Latin}/u.test(c)).length;
  if (nonLatin / letters.length > 0.5) return 'none';
  const words = (text.toLowerCase().match(/[\p{Script=Latin}'’]+/gu) ?? []).filter((w) => w.length > 0);
  const en = words.filter((w) => ENGLISH_WORDS.has(w)).length;
  const foreign = words.filter((w) => FOREIGN_WORDS.has(w)).length;
  if (words.length >= 5 && foreign >= 3 && foreign > en * 2) return 'none';
  // Short copy: "Garantierte Rendite von 10% pro Jahr. Kein Risiko." has no English word and some foreign ones.
  if (words.length >= 4 && en === 0 && foreign >= 1) return 'none';
  if (nonLatin >= 2) return 'part';
  // A line in another language among English lines.
  for (const line of text.split('\n')) {
    const lw = line.toLowerCase().match(/[\p{Script=Latin}'’]+/gu) ?? [];
    const lf = lw.filter((w) => FOREIGN_WORDS.has(w)).length;
    if (lw.length >= 5 && lf >= 3 && lf > 2 * lw.filter((w) => ENGLISH_WORDS.has(w)).length) return 'part';
  }
  return 'all';
}
export const NOT_ENGLISH_NOTE = 'This copy does not look like English. FairPromo’s rules only read English, so it was not checked. Check it in its own language, or check an English version.';
export const PART_ENGLISH_NOTE = 'Parts of this copy are not in English. FairPromo’s rules only read English, so those parts were not checked.';

/**
 * The firm's own trading right before a gain: "Brindlemoor sales are up 8% this month", "our revenue rose 12%".
 * That is news about the business, not the reader's money, so a past-performance rule does not read it.
 */
const FIRM_TRADING_BEFORE =
  /\b(?:sales|revenues?|turnover|orders|bookings|sign[- ]?ups|downloads|footfall|traffic|headcount|deliveries|exports|output|production|customer\s+numbers|subscriber\s+numbers|staff\s+numbers)\s+(?:have\s+|has\s+|have\s+been\s+|has\s+been\s+|were\s+|was\s+|are\s+|is\s+)?$/i;
const MONEY_SHAPE_RULE = 'ai-and-advertising-claims/money-shape-promise';
/** A line that warns or gives the firm's own trading news, with no push to buy: no missing-warning check starts on it. */
const quietSentence = (t: string) => !t.trim() || ((warns(t) || (FIRM_FIGURES.test(t) && !NAMES_A_HOLDER.test(t))) && !SELL_PUSH.test(t) && !OUTCOME.test(without(t, PLAIN_WARNING)));
const quietLine = (l: string) => l.split(/(?<=[.!?])\s+(?=["“‘'(#]?[A-Z\d])/).every(quietSentence);
/** A fixed-term savings bond is savings, not a bond fund: "one-year bond is 4.6% gross, fixed". */
const SAVINGS_BOND = /\b(?:(?:one|two|three|four|five|\d+)[\s-](?:year|month)\s+(?:fixed(?:[\s-]rate)?\s+)?|fixed[\s-](?:rate|term)\s+|savings\s+|deposit\s+)bonds?\b/gi;
const savingsBond = (l: string) => l.replace(SAVINGS_BOND, 'savings account');

export function check(original: string, allPacks: RulePack[], settings: CheckSettings): Report {
  // The rules read a plain form of the copy; every finding is mapped back to the words as written.
  const norm = normalise(original);
  const text = norm.text;
  const available = allPacks.map((p) => p.id);
  const packIds = settings.packs?.length ? settings.packs.filter((p) => available.includes(p)) : packsForCountries(settings.countries, available);
  const packs = allPacks.filter((p) => packIds.includes(p.id));
  const lines = splitLines(text);
  const findings: Finding[] = [];
  const products = effectiveProducts(text, settings);
  // The product gate: a rule that names '@product:crypto' in when or alsoWhen runs when the person
  // chose crypto, or when the copy names a coin, a ticker or a wallet, as well as on the pack's own cues.
  const gateOpen = new Set<Product>(settings.products ?? []);
  for (const p of PRODUCTS) if (GATE_CUES[p]?.test(text)) gateOpen.add(p);
  const passes = (list: string[] | undefined, gates: Product[] | undefined) =>
    !list || gates?.some((g) => gateOpen.has(g)) || anyMatch(list, text);

  // Copy about an everyday thing that names no product and says nothing about money promises nothing about money.
  const unsurePrices = new Set<number>();
  const moneyless = !settings.products?.length && !detectProducts(text).length && !MONEY_WORDS.test(text) && plainSubject(text);

  for (const pack of packs) {
    for (const rule of pack.rules) {
      if (!ruleApplies(rule, settings, products)) continue;
      if (moneyless && MONEYLESS_CHECKS.has(rule.check) && (rule.kind ?? (rule.requires ? 'requires' : 'pattern')) === 'pattern') continue;
      if (!passes(rule.when, rule.gates?.when)) continue;
      if (!passes(rule.alsoWhen, rule.gates?.alsoWhen)) continue;
      if (rule.unlessAnywhere && anyMatch(rule.unlessAnywhere, text)) continue;
      const kind = rule.kind ?? (rule.requires ? 'requires' : 'pattern');

      if (kind === 'pattern') {
        // A rule for one product (crypto, say) that runs because the copy names it somewhere reads only
        // the paragraphs about it: a fund paragraph in copy that also sells bitcoin is not crypto.
        const gated = rule.gates?.when?.filter((g) => !settings.products?.includes(g)) ?? [];
        const offTopic = (i: number) => {
          if (!gated.length || gated.length < (rule.gates?.when?.length ?? 0)) return false;
          const para = paragraphOf(lines, i);
          if (gated.some((g) => GATE_CUES[g]?.test(para)) || anyMatch(rule.when, para)) return false;
          return OTHER_PRODUCT_CUE.test(para);
        };
        lines.forEach((lineText, i) => {
          if (rule.headline && !isHeadline(lines, i)) return;
          if (offTopic(i)) return;
          // An unless pattern that starts at the line (^) reads the whole line. Any other is read in the
          // match's own sentence, so "Our fund is 100% safe. Nothing is guaranteed." still flags the first.
          const [ruleLine, ruleSentence] = splitUnless(rule.unless);
          if (anyMatch(ruleLine, lineText)) return;
          if (rule.near && anyMatch(rule.near, paragraphOf(lines, i))) return;
          // A family's matches are always read with the negation guard, and its own unless list only quiets them.
          const sets: MatchSet[] = [{ patterns: rule.patterns ?? [], guard: !!rule.skipNegated, unless: ruleSentence }];
          for (const f of rule.families ?? []) {
            const [famLine, famSentence] = splitUnless(f.unless);
            if (!anyMatch(famLine, lineText)) sets.push({ patterns: f.patterns, guard: true, unless: [...ruleSentence, ...famSentence], needs: f.needs });
          }
          for (const h of lineMatches(sets, lineText)) {
            if (rule.check === 'performance-claims' && FIRM_TRADING_BEFORE.test(lineText.slice(0, h.start))) continue;
            findings.push(finding(rule, i, h.start, h.end, h.match));
          }
          // Two shapes read by their numbers: a sum that grows into a bigger one, and a rate by the day.
          if (rule.id === MONEY_SHAPE_RULE)
            for (const h of moneyShapes(lineText))
              if (!negated(lineText, h.start, h.match, h.end) && !findings.some((f) => f.line === i && f.ruleId === rule.id && f.start < h.end && h.start < f.end))
                findings.push(finding(rule, i, h.start, h.end, h.match));
        });
      } else if (kind === 'requires') {
        // A trigger that is only ever denied ("we do not pay interest on e-money tokens") does not start the check.
        // A warning, or the firm's own trading news, does not start a check for a missing warning: "Investing puts your
        // money at risk" needs no capital at risk line, and "our orders rose 9%" no past-performance warning.
        const live = lines.filter((l) => !quietLine(l)).map(savingsBond);
        if (!live.length) continue;
        if (rule.priceGate === 'credit-price') {
          // A weekly or monthly price is read sentence by sentence: see credit-price.ts.
          const { credit: hit, unsure } = creditPrice(lines);
          if (!anyMatch(rule.requires, text) && !anyMatch(rule.unless, text)) {
            if (hit) findings.push({ ...finding(rule, hit.line, hit.start, hit.end, hit.match), missing: true });
            // A price the copy leaves unclear (a bill in copy that also sells credit) is handed back, not guessed.
            for (const u of unsure) unsurePrices.add(u.line);
          }
          continue;
        }
        if (rule.when && !rule.gates?.when?.some((g) => gateOpen.has(g)) && !live.some((l) => rule.when!.some((p) => liveMatch(p, l)))) continue;
        // For a whole-copy check, unless is read across the whole copy too.
        if (!anyMatch(rule.requires, text) && !anyMatch(rule.unless, text)) {
          const trigger = firstMatch(rule.when ?? [], lines);
          // A general credit rule set off only by a weekly or monthly price follows the same reading as the UK rule:
          // a price that is not clearly credit is handed back or left alone, never flagged here.
          if (rule.priceGate === 'price-trigger' && trigger && PRICE_ONLY.test(trigger.match)) {
            const { credit, unsure } = creditPrice(lines);
            if (!credit) {
              for (const u of unsure) unsurePrices.add(u.line);
              continue;
            }
          }
          findings.push({ ...finding(rule, trigger?.line ?? -1, trigger?.start ?? 0, trigger?.end ?? 0, trigger?.match ?? ''), missing: true });
        }
      } else if (kind === 'placement') {
        const hit = placementProblem(rule, lines);
        if (hit) findings.push({ ...finding(rule, hit.line, hit.start, hit.end, hit.match), missing: hit.line < 0 || undefined });
      } else if (kind === 'reminder') {
        if (lines.every(quietLine)) continue;
        findings.push({ ...finding(rule, -1, 0, 0, ''), missing: true });
      } else if (kind === 'audience-legend') {
        if (settings.audience === 'retail') continue;
        if (!anyMatch([LEGEND[settings.audience]], text)) findings.push({ ...finding(rule, -1, 0, 0, ''), missing: true });
      } else if (kind === 'legend-channel-mismatch') {
        const hasLegend = anyMatch([LEGEND.professional, LEGEND.institutional], text);
        const publicChannel = settings.channels.includes('public-social');
        const retail = settings.audience === 'retail';
        if (hasLegend && (publicChannel || retail)) {
          const hit = firstMatch([LEGEND.professional, LEGEND.institutional], lines);
          findings.push(finding(rule, hit?.line ?? -1, hit?.start ?? 0, hit?.end ?? 0, hit?.match ?? ''));
        }
      } else if (kind === 'consumer-language') {
        if (settings.audience === 'retail') continue;
        lines.forEach((lineText, i) => {
          for (const h of lineMatches([{ patterns: rule.patterns ?? [], guard: false }], lineText)) {
            findings.push(finding(rule, i, h.start, h.end, h.match));
          }
        });
      } else if (kind === 'distribution-legend') {
        for (const country of settings.excludedCountries) {
          const name = COUNTRY_NAMES[country.toUpperCase()] ?? country;
          const legend = String.raw`not\s+(for|intended\s+for)\s+(distribution|release|publication|use)[^.\n]{0,40}\b(in|into|to|within)\s+` + name;
          if (!anyMatch([legend], text)) {
            findings.push({
              ...finding(rule, -1, 0, 0, ''),
              missing: true,
              suggestion: rule.fix.replace(/\{country\}/g, countryLabel(country)),
              insert: (rule.insert ?? '').replace(/\{country\}/g, countryLabel(country)),
            });
          }
        }
      }
    }
  }

  // One fix can cover two rules (the crypto warning also says capital is at risk), so only the one to act on is shown.
  // A finding on a line stands aside only for one on the same line, or for a whole-copy finding, so a
  // market rule that caught one line never hides the general check on another.
  const ruleById = new Map(packs.flatMap((p) => p.rules.map((r) => [r.id, r] as const)));
  const skipped = new Set<Finding>();
  const wholeCopy = (f: Finding) => {
    const r = ruleById.get(f.ruleId);
    return f.line < 0 || !!f.missing || (r?.kind ?? (r?.requires ? 'requires' : 'pattern')) !== 'pattern';
  };
  for (const f of findings) {
    const skip = ruleById.get(f.ruleId)?.skipIfFound;
    if (skip?.length && findings.some((g) => g !== f && skip.includes(g.ruleId) && (wholeCopy(f) || wholeCopy(g) || g.line === f.line))) skipped.add(f);
  }
  // A general check stands aside when a market rule flags the same words: the market rule is the one to cite.
  // A market reminder that something is missing (such as the firm's status) flags nothing, so it never counts.
  for (const f of findings) {
    // One that cites the market's own rule (localSources) is that market's finding, so it stays.
    if (!ALWAYS_PACKS.includes(f.pack) || f.check === 'ai-claims' || f.line < 0) continue;
    if (localSource(ruleById.get(f.ruleId), settings.countries, products)) continue;
    // A lower market flag on the same words never hides a must-fix: "11% a year" asked to be balanced is not
    // the promise "nothing can change that".
    if (findings.some((g) => !ALWAYS_PACKS.includes(g.pack) && !skipped.has(g) && !g.missing && g.line === f.line && g.start < f.end && f.start < g.end && sevRank(g.severity) <= sevRank(f.severity))) skipped.add(f);
  }
  for (let i = findings.length - 1; i >= 0; i--) if (skipped.has(findings[i]!)) findings.splice(i, 1);
  for (const f of findings) {
    if (f.line < 0) continue;
    const at = toOriginal(norm, f.line, f.start, f.end);
    if (at.match !== f.match) f.suggestion = f.suggestion.split(f.match).join(at.match);
    Object.assign(f, at);
  }
  // A general check in a market with its own rule for the claim cites that rule, not the general source.
  for (const f of findings) {
    const local = localSource(ruleById.get(f.ruleId), settings.countries, products);
    if (!local) continue;
    const { countries: _c, products: _p, explanation, ...source } = local;
    f.source = source;
    if (explanation) f.explanation = explanation;
  }
  // A missing warning is must fix only on copy that pushes a named product and carries no risk words of its own.
  // "Join our webinar to learn how bonds work" pushes nothing; "the fund fell 8% and may fall again" already
  // says it can fall; "you will need photo ID to open an account" names no product. Each is should fix: the
  // market's exact wording is still asked for.
  const named = !!settings.products?.length || detectProducts(text).length > 0;
  // "Lessons in our investing course" names investing, but sells a course: the product words sit only inside the course.
  const course = named && !settings.products?.length && detectProducts(text.replace(COURSE, ' ')).length === 0;
  // "Our new video explains how to think about risk": a video, podcast, blog post or explainer about investing
  // teaches; it does not sell an investment, unless the copy also pushes the reader to buy or sign up.
  const teaching = named && !settings.products?.length && TEACHING.test(text) && !SELL_PUSH.test(text);
  const softer = !named ? 'the copy does not say what it promotes' : course ? 'the copy promotes a course about investing, not an investment' : teaching ? 'the copy promotes a video, podcast or article about investing, not an investment' : !PROMO_CUE.test(text) ? 'the copy does not push the reader to buy or act' : feeOnly(text) ? 'the copy states a fee, not a return' : ownRisk(text) ? 'the copy already warns in its own words' : '';
  if (softer) {
    for (const f of findings) {
      if (!f.missing || f.severity !== 'high' || f.line < -1) continue;
      const r = ruleById.get(f.ruleId);
      if ((r?.kind ?? (r?.requires ? 'requires' : 'pattern')) !== 'requires') continue;
      f.severity = 'medium';
      f.explanation = `Should fix, not must fix, because ${softer}. ${f.explanation}`;
    }
  }
  findings.sort((a, b) => sevRank(a.severity) - sevRank(b.severity) || a.line - b.line || a.start - b.start);
  mergeSameAsk(findings);
  // Copy in another language may well carry its warnings in that language, which the rules cannot
  // read, so a missing warning is not reported for it. What the rules found in English words stays.
  const english = englishCoverage(original);
  if (english === 'none') for (let i = findings.length - 1; i >= 0; i--) if (findings[i]!.missing) findings.splice(i, 1);
  // A sum, a rate or a multiple next to a gain word that no rule read is not "no issues": the rules catch the
  // wording they know, so the line is handed to a person or the AI second read. Added after the eighth review.
  if (english !== 'none' && !findings.some((f) => !f.missing && f.severity !== 'low')) {
    // Only a line that reads as an offer to the reader ("you", "we will", "get"), with no warning or denial in
    // the copy: a clean ad that states a rate with its basis and its risks is not handed back.
    const offerLine = (l: string) =>
      UNREAD_FIGURE.test(l) && (GAIN_NEAR.test(l) || (l.match(new RegExp(UNREAD_FIGURE.source, 'gi')) ?? []).length > 1) && OFFER_TO_READER.test(l) && !warns(l) && !REPORTED_WARNING.test(l) && !PRICE_UNIT.test(l) && !/\bfrom\s+[£$€]\s?\d[\d,.]*\s+(?:each|a|an|per)\b/.test(l) && !/\b(?:not|no|never|don['’]?t|doesn['’]?t|won['’]?t|cannot|can['’]?t)\b/i.test(l) &&
      !/\b(?:fees?|charges?|costs?|prices?|priced|repay\w*|borrow\w*|interest|instal?ments?|split|spread|off|discount\w*|save|saving|rates?|APY|AER|APR)\b|\bp\.?a\.?(?![a-z])/i.test(l);
    const warned = ownRisk(text) || /\b(?:capital\s+at\s+risk|past\s+performance|terms\s+(?:and\s+conditions\s+)?apply|representative|AER|APY|APR|risk\s+warning|lose\s+(?:all|some|part|the\s+(?:lot|money|capital|value|whole|amount|sum))\b)/i.test(text);
    // A question ("how long does it take to double your money at 5%?") asks; a line another rule already read is covered.
    const at = warned ? -1 : lines.findIndex((l, i) => offerLine(l) && !l.includes('?') && !findings.some((f) => f.line === i && f.severity !== 'low'));
    if (at >= 0) {
      const m = UNREAD_FIGURE.exec(lines[at]!)!;
      const spot = toOriginal(norm, at, m.index, m.index + m[0].length);
      findings.push({
        ruleId: 'fairpromo/unread-figure',
        pack: 'ai-and-advertising-claims',
        check: 'performance-claims',
        title: 'A figure no rule read',
        plain: 'Have a person or the AI second read look at this figure.',
        severity: 'medium',
        explanation:
          'This line has a figure and a word about gain, and no rule matched it. The rules catch the wording ' +
          'they know and close variants, so a new way of promising a return can slip past them. A person or ' +
          'the optional AI second read should read it before it goes out.',
        source: {
          citation: 'FairPromo method: what the rules can and cannot read',
          url: 'https://github.com/growth-marketer-builds/fairpromo/blob/main/docs/results.md',
          checked: '2026-12-05',
          basis: 'Pattern rules read the wording they were written for and close variants. New wording needs a reader.',
        },
        line: at,
        ...spot,
        suggestion: `Check "${spot.match}" by hand, or run the AI second read.`,
      });
    }
  }
  // A line no rule read is handed back unless it is plainly a price, a rate, news, service information, a warning
  // or a line with no claim in it: the rules know the wording they were written for, and a new way of promising a
  // gain or safety reads as nothing to them. Added after the ninth review and turned round after the tenth.
  const unread: { line: number; text: string }[] = [];
  const originalLines = splitLines(original);
  // Copy that carries its own risk warning has been written with the risk in mind, and a fund advert with its
  // figures and warnings is not handed back line by line.
  // A statement a rule asks for, in the words the rule suggests, is a disclosure the rules know: never handed back.
  const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9%£$€]+/g, ' ').trim();
  const asked = allPacks.flatMap((p) => p.rules.map((r) => r.insert ?? '')).filter((t) => t && !t.includes('[')).map(squash);
  const isAsked = (l: string) => {
    const q = squash(l);
    return q.length >= 12 && asked.some((t) => t === q || t.includes(q));
  };
  for (const i of [...unsurePrices].sort((a, b) => a - b))
    if (!findings.some((f) => f.line === i && f.severity !== 'low'))
      unread.push({ line: i, text: (originalLines.length === lines.length ? originalLines[i]! : lines[i]!).trim() });
  if (english !== 'none' && !ownRisk(text) && !LINE_WARNS.test(text)) {
    for (let i = 0; i < lines.length && unread.length < 5; i++) {
      if (unsurePrices.has(i)) continue;
      const l = lines[i]!;
      if (isAsked(l)) continue;
      if (plainLine(l) || (ABOUT_THE_FIRM.test(l) && !RETURN_WORD.test(l) && !NAMES_A_HOLDER.test(l))) continue;
      // The "about us" line under a press release: what the firm is, where it is based and what it looks after.
      if (firmBoilerplate(l) && !OUTCOME.test(l)) continue;
      // A line a rule read, missing statement or not, is not handed back as unread.
      if (findings.some((f) => f.line === i && !f.missing && f.severity !== 'low')) continue;
      // A rule may have asked for a statement because of this line ("add the testimonial statements") without reading
      // what the line itself claims. The line is still handed back, and says so, so the two never contradict.
      const asked = findings.some((f) => f.line === i && f.missing && f.match && f.severity !== 'low');
      unread.push({ line: i, text: (originalLines.length === lines.length ? originalLines[i]! : l).trim(), ...(asked ? { asked: true } : {}) });
    }
  }
  const counts: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;
  const total = findings.length;
  const notCovered = coverageGaps(packs, settings, products).map((g) => g.note);
  // The credit rules are for loans, cards and similar. Mortgages have their own rules, not checked yet.
  if (products.includes('credit') && re(String.raw`\b(?:re)?mortgages?\b|\b(?:secured\s+(?:on|against)|borrow\w*[^.\n]{0,60}\bagainst)\s+your\s+(?:home|property|house)\b|\bequity\s+release\b`).test(text))
    notCovered.push(
      packIds.includes('uk-fca-credit')
        ? 'For mortgages and other lending secured on a home, FairPromo checks only that the copy says the loan is secured on the home. The other mortgage rules were not checked.'
        : 'FairPromo has no rules for mortgages or other lending secured on a home yet, so those rules were not checked.',
    );
  // A credit card ad, not a credit card mentioned as a way to pay or as something you do not need.
  // Any mention of a credit card counts, unless that mention itself is a no or a way to pay: "no credit card
  // needed", "we do not accept credit cards", "pay by credit card". A "no" elsewhere in the sentence ("no annual
  // fee") never cancels it.
  const CARD_NOT_SOLD_BEFORE =
    /\b(?:no|without|any|all\s+major|major|skip\s+the|no\s+need\s+for(?:\s+a)?|(?:don['’]t|do\s+not|never)\s+need(?:\s+a|\s+your)?|(?:be\s+)?asked\s+for(?:\s+a|\s+your)?|ask\s+for(?:\s+a|\s+your)?|with(?:\s+a|\s+your)?|by|using(?:\s+a|\s+your)?|use(?:\s+a|\s+your)?|accept\w*|take|takes|link(?:\s+a|\s+your)?|pay\s+(?:off|down)(?:\s+a|\s+your|\s+all\s+your)?|consolidate(?:\s+your|\s+all\s+your)?|refinance(?:\s+your)?|add(?:\s+a|\s+your)?|borrowed\s+on(?:\s+a|\s+your)?|debit(?:\s+card)?\s+or)\s+$/i;
  // Cards that are not credit: only for a bare "card".
  const NOT_CREDIT_CARD = /\b(?:debit|gift|prepaid|loyalty|SIM|ID|library|greeting|membership|key|report|store\s+gift|ATM|bank|HSA|FSA|insurance|health|benefits?|transit|EBT|metro|rail)\s+$/i;
  // A card in a list of things to link or pay with: "link your bank accounts and credit cards".
  const CLAUSE_NOT_SOLD = /\b(?:link|connect|sync|track|import|accept\w*|pay(?:ing)?\s+(?:with|by)|add\s+(?:a|your|any)\s+(?:new\s+)?(?=(?:credit\s+|debit\s+)?cards?\b))\b[^.!?;:]{0,50}$/i;
  const NOT_CREDIT_AFTER = /^\s*(?:debit|prepaid|gift)\b/i;
  const CARD_NOT_SOLD_AFTER =
    /^\s*(?:(?:are|is)\s+not\s+accepted|aren['’]t\s+accepted|not\s+(?:needed|required|necessary)|needed|required|necessary|optional|free\b|details|number|accepted|payments?|debt|bills?|interest|balances?|into\s+one|on\s+file|(?:is|will|won['’]t)\s+(?:never\s+|not\s+)?(?:be\s+)?charged|or\s+(?:a\s+)?(?:debit|bank))/i;
  const cardSold = (at: number, len: number, bare = false) =>
    !CARD_NOT_SOLD_BEFORE.test(text.slice(Math.max(0, at - 30), at)) &&
    !CARD_NOT_SOLD_AFTER.test(text.slice(at + len, at + len + 30)) &&
    !CLAUSE_NOT_SOLD.test(text.slice(Math.max(0, at - 60), at)) &&
    !(bare && (NOT_CREDIT_CARD.test(text.slice(Math.max(0, at - 30), at)) || NOT_CREDIT_AFTER.test(text.slice(at + len, at + len + 12)))) &&
    // A business card is a contact card unless the copy talks about card perks.
    !(bare && /\b(?:business|cash)\s+$/i.test(text.slice(Math.max(0, at - 30), at)) && !CARD_FEATURES.some((f) => f.test(text)));
  // Copy that sells a loan and only mentions cards (paying them off, consolidating them) is not a card ad.
  const LOAN_AD = /\b(?:(?:personal|auto|car|student|home|consolidation)\s+loans?|refinanc\w*|consolidat\w*|mortgages?|lines?\s+of\s+credit)\b/i;
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  const CARD_FEATURES = [
    /\bannual\s+fee\b/i,
    /\bcash\s*back\b|\bcash\s+rewards?\b|\b\d+(?:\.\d+)?\s?%\s+back\b/i,
    /\bbonus\s+(?:points|miles)\b|\b\d+x\s+(?:points|miles|on)\b|\bearn\s+\d+x\b/i,
    /\bstatement\s+credits?\b|\bcardmembers?\b|\brates\s+and\s+fees\b|\bcredit\s+limits?\b|\bsubject\s+to\s+credit\s+approval\b|\bauthori[sz]ed\s+users?\b|\bcredit\s+line\b/i,
    /\bsecured\s+(?:card|Visa|Mastercard)\b|\bbuild\s+(?:your\s+)?credit\b/i,
    /\bspend\s+\$[\d,]+\s+(?:in|within)\s+(?:the\s+)?first\b/i,
    /\bchecked\s+bags?\b|\bpriority\s+boarding\b|\blounge\s+access\b|\bforeign\s+transaction\s+fees?\b|\bcompanion\s+(?:fare|pass)\b/i,
  ];
  const cardAd =
    // Any credit card mention that is not a no, a way to pay or a debt being paid off.
    // In loan copy, only a mention that offers the card ("loans and credit cards from Larkspur"), not a comparison.
    [...text.matchAll(/\bcredit\s+cards?\b/gi)].some(
      (m) =>
        cardSold(m.index!, m[0].length) &&
        (!LOAN_AD.test(text) ||
          /\b(?:apply|get|open|our|new|from|introducing|rewards?|cash\s*back|points|annual\s+fee|limits?)\b/i.test(
            sentences.find((s) => text.indexOf(s) <= m.index! && m.index! < text.indexOf(s) + s.length) ?? '',
          )),
    ) ||
    // Terms only a card has.
    /\bintro(?:ductory)?\s+APR\b|\bAPR\s+(?:on|for)\s+(?:purchases|balance\s+transfers?|cash\s+advances?)\b|\bcardmembers?\b/i.test(text) ||
    // A named card being offered: "Apply for the Larkspur Rewards Visa".
    sentences.some(
      (s) =>
        /\b(?:apply|get|open|introducing|meet|sign\s+up\s+for|pre-?approved|pre-?qualif\w*|qualify|offer)\b[^.!?\n]{0,60}(?:\b(?:Visa|Mastercard|Amex|American\s+Express)\b|\b[Cc]ards?\b)/i.test(s) &&
        !/\b(?:accept\w*(?!\s+(?:your|this|the)\s+(?:pre-?approved\s+|pre-?qualified\s+)?offer)|pay(?:ing)?\s+(?:with|by)|use\s+(?:a|your|any)|link\w*|(?:debit|gift|prepaid|loyalty|SIM|ID|library|business|greeting|membership|key|report|ATM|bank|HSA|FSA|insurance|health|benefits?|transit|EBT|metro|rail)\s+cards?)\b/i.test(s) &&
        !(/\bcash\s+cards?\b/i.test(s) && !CARD_FEATURES.some((f) => f.test(text))),
    ) ||
    // Things only a credit card offers, with no card named: "Earn 5x on flights. $695 annual fee. See rates and fees."
    (!/\bloans?\b/i.test(text) && CARD_FEATURES.filter((f) => f.test(text)).length >= 2 && CARD_FEATURES.slice(3, 6).some((f) => f.test(text))) ||
    // A card and an APR or a card perk in copy that does not sell a loan.
    (!LOAN_AD.test(text) &&
      (/\bAPR\b/.test(text) || CARD_FEATURES.some((f) => f.test(text))) &&
      [...text.matchAll(/(?<!\bcredit\s+)\b(?:[Cc]ards?|Visa|Mastercard|Amex|American\s+Express)\b/g)].some((m) => cardSold(m.index!, m[0].length, true)));
  if (packIds.includes('us-credit') && cardAd)
    notCovered.push('FairPromo has no rules for US credit card ads yet, so those rules were not checked.');
  if (english === 'none') notCovered.unshift(NOT_ENGLISH_NOTE);
  else if (english === 'part') notCovered.push(PART_ENGLISH_NOTE);
  const summary =
    english === 'none'
      ? `Not checked: this copy is not in English, and FairPromo’s rules only read English.${total ? ` ${total} possible issue${total === 1 ? ' was' : 's were'} still found in the English words.` : ''}`
      : total === 0 && unread.length && !notCovered.length
      ? `Not fully read. No rule matched ${unread.length === 1 ? 'one line, and it is' : `${unread.length} lines, and they are`} not a plain price, rate, warning, news, admin or service line, so it may use words the rules do not know. Have a person or the AI second read look before it goes out.`
      : total === 0
      ? notCovered.length
        ? 'Not fully checked. Some of this copy could not be checked against the rules for its market and product. See what was not checked.'
        : CLEAN_SUMMARY
      : `FairPromo found ${total} possible issue${total === 1 ? '' : 's'}: ${counts.high} high, ${counts.medium} medium and ${counts.low} low.`;

  return { settings, packs: packIds, findings, counts, products, notCovered, ...(unread.length ? { unread } : {}), ...(english !== 'all' ? { language: english } : {}), readability: readability(original), summary, disclaimer: DISCLAIMER };
}

/** The market's own rule for a general check, when the copy runs in that market. */
export function localSource(rule: Rule | undefined, countries: string[], products: Product[]): NonNullable<Rule['localSources']>[number] | undefined {
  const codes = countries.map((c) => c.toUpperCase());
  const inMarket = (list: string[]) => list.some((c) => codes.includes(c) || (c === 'EU' && codes.some((x) => EU_COUNTRIES.includes(x))));
  return rule?.localSources?.find((ls) => inMarket(ls.countries) && (!ls.products?.length || ls.products.some((p) => products.includes(p))));
}

/**
 * Two rules that ask for the same thing on the same line, such as the SEC and FINRA testimonial
 * statements, show as one finding that cites both. Each fix and each text to add is kept.
 */
function mergeSameAsk(findings: Finding[]): void {
  for (let i = 0; i < findings.length; i++) {
    const keep = findings[i]!;
    for (let j = findings.length - 1; j > i; j--) {
      const f = findings[j]!;
      if (f.line !== keep.line || f.line < 0 || f.plain !== keep.plain || f.ruleId === keep.ruleId) continue;
      if (!!f.missing !== !!keep.missing) continue;
      keep.also = [...(keep.also ?? []), { ruleId: f.ruleId, title: f.title, source: f.source }, ...(f.also ?? [])];
      if (f.suggestion !== keep.suggestion) keep.suggestion = `${keep.suggestion} ${f.suggestion}`;
      if (f.insert && f.insert !== keep.insert) keep.insert = keep.insert ? `${keep.insert} ${f.insert}` : f.insert;
      if (f.alsoCheck && f.alsoCheck !== keep.alsoCheck) keep.alsoCheck = keep.alsoCheck ? `${keep.alsoCheck} ${f.alsoCheck}` : f.alsoCheck;
      findings.splice(j, 1);
    }
  }
}

/** The paragraph a line sits in: the lines around it up to a blank line on each side. */
export function paragraphOf(lines: string[], i: number): string {
  let a = i;
  let b = i;
  while (a > 0 && lines[a - 1]!.trim()) a--;
  while (b < lines.length - 1 && lines[b + 1]!.trim()) b++;
  return lines.slice(a, b + 1).join('\n');
}

/** The first line with words, a subject line, or a line written in capitals. */
function isHeadline(lines: string[], i: number): boolean {
  const t = lines[i] ?? '';
  if (/^\s*subject\s*:/i.test(t)) return true;
  if (/[A-Z]{2}/.test(t) && !/[a-z]/.test(t)) return true;
  return lines.findIndex((l) => /\w/.test(l)) === i;
}

function firstMatch(patterns: string[], lines: string[]): { line: number; start: number; end: number; match: string } | undefined {
  for (let i = 0; i < lines.length; i++) {
    for (const p of patterns) {
      const m = re(p).exec(lines[i] ?? '');
      if (m) return { line: i, start: m.index, end: m.index + m[0].length, match: m[0] };
    }
  }
  return undefined;
}

/**
 * Every match of a rule's patterns on one line. A set marked guard drops a match that the words just
 * before it deny. When two patterns catch overlapping text, only the longer match is kept, so one
 * problem is reported once.
 */
/** needs: the match counts only when its sentence (or, for a sentence of three words or fewer, its line) also has one of these. */
type MatchSet = { patterns: string[]; guard: boolean; unless?: string[]; needs?: string[] };

/**
 * Splits an unless list in two. A denial ("not guaranteed", "no one can promise") is read only in the
 * match's own sentence, so a denial of one thing never hides a claim about another. A qualifier that
 * makes the claim fair ("other fees apply", "up to £85,000") may sit in the next sentence, so it, and
 * any pattern that starts at the line (^), is read on the whole line.
 */
const DENIAL_PATTERN = /(?:^|\\b|[^a-z])(?:not|never|cannot|nothing|none|nobody|unlike|no)(?=\\[sb]|[^a-z]|$)|n\(\?:'/i;
/** The claim a denial is about: a guarantee, safety, risk, a loss, cover or approval. "No strings attached" is not a denial. */
const CLAIM_WORD = /guarant|risk|safe|secur|promis|protect|cover|los[es]|insur|certain|sure|approv|regulat|licen|authori|FSCS|FDIC|SIPC/i;
function splitUnless(list: string[] | undefined): [string[], string[]] {
  const all = list ?? [];
  const sentence = (p: string) => !p.startsWith('^') && DENIAL_PATTERN.test(p) && CLAIM_WORD.test(p);
  return [all.filter((p) => !sentence(p)), all.filter(sentence)];
}

/** Ends a sentence: a stop, question or exclamation mark, then a space, but not in "p.a.", "e.g." or "U.S.". */
const SENTENCE_END = /(?<!\b[A-Za-z]\.[A-Za-z])(?<!\b(?:e\.g|i\.e|etc|vs|approx|incl|Ltd|Inc|Co|No|St|Mr|Mrs|Ms|Dr|p\.a))[.!?]+["”’)\]]*\s+/g;

/** The sentence of a line that holds the given position. */
export function sentenceAt(lineText: string, pos: number): string {
  let start = 0;
  let end = lineText.length;
  SENTENCE_END.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = SENTENCE_END.exec(lineText))) {
    const stop = m.index + m[0].length;
    if (stop <= pos) start = stop;
    else {
      end = stop;
      break;
    }
  }
  return lineText.slice(start, end);
}

/**
 * Everyday uses of claim words that promise nothing about money: a risk-free trial of an app, the safest
 * way to learn, a guaranteed minimum of experience, how long it takes to double your money. A rule's match
 * that touches one of these is dropped. Added after the fifth review on 5 December 2026.
 */
const HARMLESS = [
  /\b(?:a\s+|our\s+|the\s+)?risk[- ]free\s+(?:\d+[- ]day\s+)?(?:trial|cancellation|returns?\s+policy|test[- ]drive|demo)\b(?![^.!?\n]{0,30}\b(?:fund|portfolio|trading|trades?|invest\w*|crypto|bitcoin|shares|stocks?|margin|CFDs?|forex)\b)|\btry\s+(?:it|us|the\s+app)\s+risk[- ]free\s+for\s+\d+\s+days\b/gi,
  /\b(?:the\s+)?safest\s+way\s+to\s+(?:learn|start\s+learning|understand|read\s+up|find\s+out|practi[cs]e|try|get\s+to\s+know|explore)\b/gi,
  /\bguaranteed\s+(?:minimum\s+of\s+)?(?:[\w-]+\s+){0,3}?(?:years?\s+of\s+experience|experience|response|reply|call[- ]?back|delivery|seat|spot|place|interview|refund\s+on\s+(?:the\s+)?(?:book|course|app|subscription))\b/gi,
  /\bhow\s+long\s+(?:does\s+it|it|will\s+it|would\s+it)\s+takes?\s+to\s+(?:double|triple)\s+your\s+money\b|\brule\s+of\s+72\b|\byears?\s+to\s+double\s+your\s+money\b/gi,
  // A team or a place growing, not money: "our team is set to double in size this year".
  /\b(?:team|staff|headcount|workforce|office|offices|company|business|community|audience|membership|event)\s+(?:is|are|will|(?:is|are)\s+(?:set|going|about|due)\s+to)\s+(?:double|triple|quadruple|grow)\b(?=\s+(?:in\s+size|its\s+(?:size|headcount)|this\s+year|next\s+year|by\b))/gi,
  // A promise about learning, not money: "our lessons are guaranteed to make investing less confusing".
  /\bguaranteed\s+to\s+(?:help\s+you\s+)?(?:make\s+(?:\w+\s+){1,3}?(?:less\s+(?:confusing|daunting|scary|stressful)|easier\s+to\s+(?:understand|follow|learn)|simpler|clearer)|teach\s+you|(?:learn|understand|make\s+sense\s+of))\b/gi,
  // Safe for people or a place, not for money: "our office is completely safe for visitors", "safe to use".
  /\b(?:(?:completely|totally|perfectly|entirely|100\s?%|always)\s+)?safe\s+(?:for\s+(?:visitors|children|kids|pets|staff|guests|families|everyone|the\s+environment|patients|pupils|students|the\s+whole\s+family)|to\s+(?:use|eat|drink|visit|wear|touch|travel|wash|recycle))\b/gi,
  // A claim word held up in quotes to be explained or knocked down: "what 'risk-free' really means".
  /\b(?:what|the\s+(?:word|words|term|phrase|label|claim)|so-called|called|beware\s+of|watch\s+out\s+for)\s+['"‘“][^'"’”\n]{1,30}['"’”]/gi,
  // Up as in a building or a road: "only goes one way: up, to the 14th floor".
  /\b(?:only|ever|always)\s+(?:ever\s+)?(?:goes|go|going|moves?|moving|heads?|heading|went)\s+(?:one\s+way|up(?:wards?)?|higher|north)\b(?=[^.!?\n]{0,40}\b(?:floors?|storeys?|stories|lifts?|elevators?|stairs|staircases?|escalators?|street|road|traffic|lanes?|ladders?|balloons?|kites?|mountains?|hills?)\b)/gi,
];
function harmlessSpans(lineText: string): [number, number][] {
  const out: [number, number][] = [];
  for (const h of HARMLESS) for (const m of lineText.matchAll(h)) out.push([m.index!, m.index! + m[0].length]);
  return out;
}

function lineMatches(sets: MatchSet[], lineText: string): { start: number; end: number; match: string }[] {
  const all: { start: number; end: number; match: string }[] = [];
  const defined = sets.some((x) => x.guard) ? definedSpans(lineText) : [];
  const harmless = harmlessSpans(lineText);
  for (const { patterns, guard, unless, needs } of sets) {
    for (const p of patterns) {
      const g = re(p, true);
      let m: RegExpExecArray | null;
      while ((m = g.exec(lineText))) {
        if (m[0].length === 0) {
          g.lastIndex++;
          continue;
        }
        // A denied match is dropped before overlaps are settled, so it never hides another rule pattern's match.
        if (guard && negated(lineText, m.index, m[0], m.index + m[0].length)) continue;
        if (guard && defined.some(([a, b]) => m!.index >= a && m!.index + m![0].length <= b)) continue;
        if (unless?.length && anyMatch(unless, sentenceAt(lineText, m.index))) continue;
        if (needs?.length) {
          const said = sentenceAt(lineText, m.index);
          if (!anyMatch(needs, said.trim().split(/\s+/).length <= 3 ? lineText : said)) continue;
        }
        if (harmless.some(([a, b]) => m!.index < b && a < m!.index + m![0].length)) continue;
        // Never cut a number in two: "going to 2" in "going to 250k" quotes the whole figure.
        let end = m.index + m[0].length;
        if (/\d$/.test(m[0])) {
          const rest = /^(?:[\d,]*\d|(?:[.,]\d+)+)*(?:\.\d+)?(?:\s?(?:k|m|bn|%|x)\b|%)?/i.exec(lineText.slice(end));
          if (rest?.[0]) end += rest[0].length;
        }
        all.push({ start: m.index, end, match: lineText.slice(m.index, end) });
      }
    }
  }
  all.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
  const kept: typeof all = [];
  for (const h of all) if (!kept.some((k) => h.start < k.end && k.start < h.end)) kept.push(h);
  return kept.sort((a, b) => a.start - b.start);
}

type Hit = { line: number; start: number; end: number; match: string };
const NO_HIT: Hit = { line: -1, start: 0, end: 0, match: '' };

/** Returns where to report a placement problem, or undefined when the placement is fine. */
function placementProblem(rule: Rule, lines: string[]): Hit | undefined {
  const pl = rule.placement ?? {};
  const filled = lines.flatMap((l, i) => (l.trim() ? [i] : []));
  if (pl.minLines && filled.length < pl.minLines) return undefined;
  const hit = firstMatch(rule.requires ?? [], lines);
  if (!hit) return pl.missing ? NO_HIT : undefined;
  const pos = filled.indexOf(hit.line);
  const tooLow = pl.top !== undefined && pos >= pl.top;
  const onlyAtEnd = pl.notOnlyInLast !== undefined && pos >= filled.length * (1 - pl.notOnlyInLast);
  return tooLow || onlyAtEnd ? hit : undefined;
}

function sevRank(s: Severity): number {
  return s === 'high' ? 0 : s === 'medium' ? 1 : 2;
}

const COUNTRY_LABELS: Record<string, string> = {
  US: 'the United States',
  GB: 'the United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  SG: 'Singapore',
  HK: 'Hong Kong',
  AE: 'the United Arab Emirates',
  SA: 'Saudi Arabia',
  JP: 'Japan',
  EU: 'the European Union',
};
export function countryLabel(code: string): string {
  return COUNTRY_LABELS[code.toUpperCase()] ?? code.toUpperCase();
}

/** "2026-12-02" becomes "2 December 2026". Anything else is returned as it is. */
export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}
