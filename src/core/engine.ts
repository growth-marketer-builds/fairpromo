import { PRODUCTS, PRODUCT_LABELS } from './types.js';
import type { CheckSettings, Finding, Product, Report, Rule, RulePack, Severity } from './types.js';
import { readability } from './readability.js';

export const DISCLAIMER =
  "PromoProof is a pre-check, not legal advice. It can miss issues and can flag lines that are fine. A qualified compliance or legal professional must review and approve every communication before it is published. “No issues found by PromoProof” does not mean a communication is compliant. The software is provided as is, without warranty, under the PolyForm Shield License 1.0.0.";

/** Which packs cover which countries. The AI and advertising claims pack runs everywhere. */
export const COUNTRY_PACKS: Record<string, string[]> = {
  GB: ['uk-fca'],
  US: ['us-sec', 'us-finra'],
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

function anyMatch(patterns: string[] | undefined, text: string): boolean {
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
  crypto: String.raw`\b(crypto\w*|bitcoin|btc|eth(ereum)?|solana|tokens?|tokeni[sz]\w*|stablecoins?|usdt|usdc|defi|nfts?|web3|blockchain|altcoins?|memecoins?|coins?|(virtual|digital)\s+assets?|staking|airdrops?|hodl|on-?chain)\b`,
  // A promise that money will grow, double or be worth more is an investment claim, whatever the copy calls the pot.
  investments: String.raw`\b(invest\w*|funds?|portfolios?|shares|stocks?|equit(y|ies)|bonds?|isas?|sipps?|pensions?|etfs?|returns?|dividends?|wealth|trading|trade|brokerage|securities|pots?|will\s+(double|triple|\d+x)|(grow|worth)\b[^.\n]{0,25}\d+(\.\d+)?\s?%)`,
  savings: String.raw`\b(savings?|savers?|aer|easy[\s-]access|fixed[\s-]rate\s+(saver|bond|account)s?|(notice|deposit|current)\s+accounts?|interest\s+rates?|deposits?)\b`,
  payments: String.raw`\b(payments?|pay\s+(anyone|friends|in\s+store|online)|send(ing)?\s+money|money\s+transfers?|transfers?|e-?money|debit\s+cards?|prepaid|remittances?|fx|exchange\s+rates?|cards?)\b`,
  credit: String.raw`\b(loans?|apr|credit\s+cards?|borrow\w*|mortgages?|overdrafts?|bnpl|buy\s+now,?\s+pay\s+later|credit\s+(limit|line)s?)\b`,
};

/** The products the copy seems to promote, from its own words. Empty when it does not say. */
// Tickers are only read in capitals, so "sol" or "link" in a sentence is not a coin. "$KORA" is a ticker, "$30" is not.
const TICKERS = /\b(?:BTC|ETH|SOL|XRP|ADA|DOGE|BNB|DOT|AVAX|MATIC|LTC|TRX|SHIB|LINK|TON|PEPE)\b|\$[A-Z]{2,6}\b/;

export function detectProducts(text: string): Product[] {
  return PRODUCTS.filter((p) => re(PRODUCT_WORDS[p]).test(text) || (p === 'crypto' && TICKERS.test(text)));
}

/** What the rules run for: what the person chose, else what the words say, else everything. */
export function effectiveProducts(text: string, settings: CheckSettings): Product[] {
  if (settings.products?.length) return [...settings.products];
  const found = detectProducts(text);
  return found.length ? found : [...PRODUCTS];
}

const PACK_PLACES: Record<string, string> = {
  'uk-fca': 'UK',
  'us-sec': 'US',
  'us-finra': 'US',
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

/**
 * Plain notes on what PromoProof could not check: a country with no rules at all, or a country whose
 * rules are written for other products. A clean result never hides one of these.
 */
function notCoveredNotes(packs: RulePack[], settings: CheckSettings, products: Product[]): string[] {
  const notes: string[] = [];
  const seen = new Set<string>();
  const productWords = listWords(products.map((p) => PRODUCT_LABELS[p]));
  for (const country of settings.countries) {
    const code = country.toUpperCase();
    const ids = COUNTRY_PACKS[code];
    if (!ids) {
      const note = `PromoProof has no rules for ${countryLabel(code)} yet, so nothing was checked against its rules.`;
      if (!seen.has(note)) notes.push(note), seen.add(note);
      continue;
    }
    for (const pack of packs.filter((p) => ids.includes(p.id))) {
      if (!pack.products || pack.products.some((x) => products.includes(x))) continue;
      const place = PACK_PLACES[pack.id] ?? countryLabel(code);
      const anyRule = pack.rules.some((r) => !r.products || r.products.some((x) => products.includes(x)));
      const covers = listWords(pack.products.map((p) => PRODUCT_LABELS[p]));
      const note = anyRule
        ? `PromoProof's ${place} rules are written for ${covers}. This copy looks like ${productWords}, so only a few general ${place} checks ran.`
        : `PromoProof has no ${place} rules for ${productWords} yet, so this copy was not checked against them.`;
      if (!seen.has(note)) notes.push(note), seen.add(note);
    }
  }
  return notes;
}

function finding(rule: Rule, line: number, start: number, end: number, match: string): Finding {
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
};

export function splitLines(text: string): string[] {
  return text.replace(/\r\n?/g, '\n').split('\n');
}

export function check(text: string, allPacks: RulePack[], settings: CheckSettings): Report {
  const available = allPacks.map((p) => p.id);
  const packIds = settings.packs?.length ? settings.packs.filter((p) => available.includes(p)) : packsForCountries(settings.countries, available);
  const packs = allPacks.filter((p) => packIds.includes(p.id));
  const lines = splitLines(text);
  const findings: Finding[] = [];
  const products = effectiveProducts(text, settings);

  for (const pack of packs) {
    for (const rule of pack.rules) {
      if (!ruleApplies(rule, settings, products)) continue;
      if (rule.when && !anyMatch(rule.when, text)) continue;
      if (rule.alsoWhen && !anyMatch(rule.alsoWhen, text)) continue;
      if (rule.unlessAnywhere && anyMatch(rule.unlessAnywhere, text)) continue;
      const kind = rule.kind ?? (rule.requires ? 'requires' : 'pattern');

      if (kind === 'pattern') {
        lines.forEach((lineText, i) => {
          if (anyMatch(rule.unless, lineText)) return;
          for (const h of lineMatches(rule.patterns ?? [], lineText)) {
            findings.push(finding(rule, i, h.start, h.end, h.match));
          }
        });
      } else if (kind === 'requires') {
        // For a whole-copy check, unless is read across the whole copy too.
        if (!anyMatch(rule.requires, text) && !anyMatch(rule.unless, text)) {
          const trigger = firstMatch(rule.when ?? [], lines);
          findings.push({ ...finding(rule, trigger?.line ?? -1, trigger?.start ?? 0, trigger?.end ?? 0, trigger?.match ?? ''), missing: true });
        }
      } else if (kind === 'placement') {
        const hit = placementProblem(rule, lines);
        if (hit) findings.push({ ...finding(rule, hit.line, hit.start, hit.end, hit.match), missing: hit.line < 0 || undefined });
      } else if (kind === 'reminder') {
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
          for (const h of lineMatches(rule.patterns ?? [], lineText)) {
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
  const found = new Set(findings.map((f) => f.ruleId));
  const ruleById = new Map(packs.flatMap((p) => p.rules.map((r) => [r.id, r] as const)));
  for (let i = findings.length - 1; i >= 0; i--) {
    const skip = ruleById.get(findings[i]!.ruleId)?.skipIfFound;
    if (skip?.some((id) => found.has(id))) findings.splice(i, 1);
  }
  findings.sort((a, b) => sevRank(a.severity) - sevRank(b.severity) || a.line - b.line || a.start - b.start);
  const counts: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;
  const total = findings.length;
  const notCovered = notCoveredNotes(packs, settings, products);
  const summary =
    total === 0
      ? notCovered.length
        ? 'No issues found in the rules that ran, but some of this copy could not be checked. See what was not checked.'
        : 'No issues found by PromoProof in the packs that ran.'
      : `PromoProof found ${total} possible issue${total === 1 ? '' : 's'}: ${counts.high} high, ${counts.medium} medium and ${counts.low} low.`;

  return { settings, packs: packIds, findings, counts, products, notCovered, readability: readability(text), summary, disclaimer: DISCLAIMER };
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
 * Every match of a rule's patterns on one line. When two patterns catch overlapping text, only the
 * longer match is kept, so one problem is reported once.
 */
function lineMatches(patterns: string[], lineText: string): { start: number; end: number; match: string }[] {
  const all: { start: number; end: number; match: string }[] = [];
  for (const p of patterns) {
    const g = re(p, true);
    let m: RegExpExecArray | null;
    while ((m = g.exec(lineText))) {
      if (m[0].length === 0) {
        g.lastIndex++;
        continue;
      }
      all.push({ start: m.index, end: m.index + m[0].length, match: m[0] });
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
