import { check, COUNTRY_PACKS, countryLabel, DISCLAIMER, PACKS, packsForCountries, splitLines } from '../../src/core/index.js';
import { CONTENT_TYPES } from '../../src/core/types.js';
import type { Audience, Channel, CheckSettings, ContentType, Finding, Report, Severity } from '../../src/core/types.js';
import { addApproval, LOG_LIMITS, logToCsv, nextStage, normalise, sha256, STAGES, verifyLog } from '../../src/core/approval.js';
import type { ApprovalEntry, Decision, Stage } from '../../src/core/approval.js';
import { SAMPLES } from './samples.js';
import { ACCEPT, parseFile } from './parse.js';

// ---------- Small DOM helpers. User text is only ever set with textContent, never as HTML. ----------

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | boolean | ((e: Event) => void)> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false) el.setAttribute(k, v);
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function store<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`promoproof:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(`promoproof:${key}`, JSON.stringify(value));
  } catch {
    // Private windows can block storage. The page still works; the log just will not survive a reload.
  }
}

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- Labels ----------

const TYPE_LABEL: Record<ContentType, string> = {
  'press-release': 'Press release',
  blog: 'Blog post',
  'social-post': 'Social post',
  'influencer-post': 'Paid creator or influencer post',
  email: 'Email',
  ad: 'Ad',
  'landing-page': 'Landing page or web page',
  deck: 'Deck',
  'video-script': 'Video script',
  faq: 'FAQ',
};
const AUDIENCES: [Audience, string][] = [
  ['retail', 'Retail (the public)'],
  ['professional', 'Professional investors'],
  ['institutional', 'Institutional investors'],
];
const CHANNELS: [Channel, string][] = [
  ['public-social', 'Public social media'],
  ['website', 'Website'],
  ['app', 'App'],
  ['email', 'Email'],
  ['print', 'Print'],
  ['broadcast', 'TV, radio or podcast'],
  ['private-meeting', 'Private meeting'],
];
const REGIONS: [string, string][] = [
  ['GB', 'United Kingdom'],
  ['US', 'United States'],
  ['EU', 'European Union'],
  ['CA', 'Canada'],
  ['SG', 'Singapore'],
  ['HK', 'Hong Kong'],
  ['AU', 'Australia'],
  ['AE', 'United Arab Emirates'],
  ['SA', 'Saudi Arabia'],
];
const EXCLUDABLE = ['US', 'GB', 'CA', 'AU', 'SG', 'HK', 'AE', 'SA', 'JP'];
const SEV_TEXT: Record<Severity, string> = { high: 'High', medium: 'Medium', low: 'Low' };
// Shapes as well as colour, so severity never relies on colour alone.
const SEV_ICON: Record<Severity, string> = { high: '▲', medium: '◆', low: '●' };
const STAGE_TEXT: Record<Stage, string> = { marketing: 'Marketing', compliance: 'Compliance', legal: 'Legal' };
const DECISIONS: [Decision, string][] = [
  ['approve', 'Approve'],
  ['request-changes', 'Request changes'],
  ['reject', 'Reject'],
];
const DISMISS_REASONS = [
  'Not relevant to this piece',
  'Covered elsewhere in the communication',
  'Compliance has approved this wording',
  'False flag: the wording is accurate',
];

// ---------- State ----------

interface State {
  docId: string;
  title: string;
  text: string;
  settings: CheckSettings;
  hasImages: boolean;
  editing: boolean;
  dismissed: Record<string, string>;
  rewrites: Record<string, string>;
  logs: Record<string, ApprovalEntry[]>;
  active?: string;
}

const first = SAMPLES[0]!;
const state: State = {
  docId: first.id,
  title: first.label,
  text: first.text,
  settings: { ...first.settings },
  hasImages: false,
  editing: false,
  dismissed: {},
  rewrites: {},
  logs: store<Record<string, ApprovalEntry[]>>('logs', {}),
};

let report: Report = check(state.text, PACKS, state.settings);
const keyOf = (f: Finding) => `${f.ruleId}@${f.line}:${f.start}`;
const activeFindings = () => report.findings.filter((f) => !(keyOf(f) in state.dismissed));

function effectiveReport(): Report {
  const findings = activeFindings();
  const counts = { high: 0, medium: 0, low: 0 };
  for (const f of findings) counts[f.severity]++;
  const n = findings.length;
  const dismissed = report.findings.length - n;
  const summary =
    (n === 0
      ? 'No issues found by PromoProof in the packs that ran.'
      : `PromoProof found ${n} possible issue${n === 1 ? '' : 's'}: ${counts.high} high, ${counts.medium} medium and ${counts.low} low.`) +
    (dismissed ? ` ${dismissed} dismissed with a reason.` : '');
  return { ...report, findings, counts, summary };
}

// ---------- Setup ----------

function setupStatic() {
  $('disclaimer').textContent = DISCLAIMER;
  $<HTMLInputElement>('file').accept = ACCEPT;

  const samples = $('samples');
  for (const s of SAMPLES) {
    samples.append(
      h(
        'div',
        { role: 'listitem' },
        h(
          'button',
          { type: 'button', class: 'sample', 'data-id': s.id, 'aria-pressed': 'false', onclick: () => loadSample(s.id) },
          h('strong', {}, `${s.persona}: ${s.label}`),
          h('span', {}, s.role),
        ),
      ),
    );
  }

  const type = $<HTMLSelectElement>('type');
  for (const t of CONTENT_TYPES) type.append(h('option', { value: t }, TYPE_LABEL[t]));
  type.addEventListener('change', () => {
    state.settings.contentType = type.value as ContentType;
    rerun();
  });

  const audience = $('audience');
  for (const [value, text] of AUDIENCES) {
    audience.append(
      h('label', {}, h('input', { type: 'radio', name: 'audience', value, onchange: () => {
        state.settings.audience = value;
        rerun();
      } }), text),
    );
  }

  const available = PACKS.map((p) => p.id);
  const countries = $('countries');
  const covered: string[] = [];
  for (const [code, name] of REGIONS) {
    const codes = code === 'EU' ? ['FR'] : [code];
    const hasPack = packsForCountries(codes, available).some((p) => (COUNTRY_PACKS[codes[0]!] ?? []).includes(p));
    if (hasPack) covered.push(name);
    countries.append(
      h('label', {}, h('input', { type: 'checkbox', name: 'country', value: code, disabled: !hasPack, onchange: readCountries }), name),
    );
  }
  $('packs-note').textContent = `Rule packs in this version: ${covered.join(', ')}, plus AI and advertising claims where added. Greyed-out regions are coming next.`;

  const excluded = $('excluded');
  for (const code of EXCLUDABLE) {
    excluded.append(
      h('label', {}, h('input', { type: 'checkbox', name: 'excluded', value: code, onchange: readExcluded }), countryLabel(code).replace(/^the /, '')),
    );
  }

  const channels = $('channels');
  for (const [value, text] of CHANNELS) {
    channels.append(h('label', {}, h('input', { type: 'checkbox', name: 'channel', value, onchange: readChannels }), text));
  }

  const decision = $('decision');
  for (const [value, text] of DECISIONS) {
    decision.append(h('label', {}, h('input', { type: 'radio', name: 'decision', value, checked: value === 'approve' }), text));
  }

  $('edit').addEventListener('click', toggleEdit);
  $('paste').addEventListener('click', () => {
    setDocument('custom', 'Your copy', '', false);
    if (!state.editing) toggleEdit();
  });
  $<HTMLTextAreaElement>('editor').addEventListener('input', debounce(() => {
    state.text = $<HTMLTextAreaElement>('editor').value;
    state.dismissed = {};
    state.rewrites = {};
    rerun();
  }, 250));
  $<HTMLInputElement>('file').addEventListener('change', onFile);
  $('export-docx').addEventListener('click', exportDocx);
  $('export-json').addEventListener('click', () =>
    download('promoproof-report.json', JSON.stringify(effectiveReport(), null, 2), 'application/json'),
  );
  $('signoff').addEventListener('submit', onSignoff);
  $('export-pdf').addEventListener('click', exportPdf);
  $('export-csv').addEventListener('click', exportCsv);
  $('clear-log').addEventListener('click', clearLog);
}

function readChecked(name: string): string[] {
  return [...document.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map((i) => i.value);
}
function readCountries() {
  state.settings.countries = readChecked('country').flatMap((c) => (c === 'EU' ? ['FR'] : [c]));
  rerun();
}
function readExcluded() {
  state.settings.excludedCountries = readChecked('excluded');
  rerun();
}
function readChannels() {
  state.settings.channels = readChecked('channel') as Channel[];
  rerun();
}

function syncSettingsForm() {
  const s = state.settings;
  $<HTMLSelectElement>('type').value = s.contentType;
  document.querySelectorAll<HTMLInputElement>('input[name="audience"]').forEach((i) => (i.checked = i.value === s.audience));
  const shown = s.countries.map((c) => (COUNTRY_PACKS[c]?.includes('eu-mica') ? 'EU' : c));
  document.querySelectorAll<HTMLInputElement>('input[name="country"]').forEach((i) => (i.checked = shown.includes(i.value)));
  document.querySelectorAll<HTMLInputElement>('input[name="excluded"]').forEach((i) => (i.checked = s.excludedCountries.includes(i.value)));
  document.querySelectorAll<HTMLInputElement>('input[name="channel"]').forEach((i) => (i.checked = s.channels.includes(i.value as Channel)));
}

function debounce(fn: () => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return () => {
    clearTimeout(t);
    t = setTimeout(fn, ms);
  };
}

// ---------- Loading documents ----------

function setDocument(id: string, title: string, text: string, hasImages: boolean, settings?: CheckSettings) {
  state.docId = id;
  state.title = title;
  state.text = text;
  state.hasImages = hasImages;
  state.dismissed = {};
  state.rewrites = {};
  state.active = undefined;
  if (settings) state.settings = { ...settings, countries: [...settings.countries], excludedCountries: [...settings.excludedCountries], channels: [...settings.channels] };
  $<HTMLTextAreaElement>('editor').value = text;
  document.querySelectorAll<HTMLButtonElement>('.sample').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  syncSettingsForm();
  rerun();
}

function loadSample(id: string) {
  const s = SAMPLES.find((x) => x.id === id);
  if (!s) return;
  if (state.editing) toggleEdit();
  setDocument(s.id, s.label, s.text, false, s.settings);
  $('file-status').textContent = `Loaded the sample for ${s.persona}, ${s.role.toLowerCase()}. The company in it is made up.`;
}

async function onFile() {
  const input = $<HTMLInputElement>('file');
  const file = input.files?.[0];
  if (!file) return;
  const status = $('file-status');
  status.textContent = `Reading ${file.name} in your browser...`;
  try {
    const parsed = await parseFile(file);
    if (!parsed.text.trim()) throw new Error('No text was found in that file. If it is a scanned PDF, its text is an image PromoProof cannot read.');
    if (state.editing) toggleEdit();
    setDocument(`file:${file.name}`, file.name, parsed.text, parsed.hasImages);
    status.textContent = `Read ${file.name}. Nothing was uploaded.`;
  } catch (e) {
    status.textContent = (e as Error).message;
  } finally {
    input.value = '';
  }
}

function toggleEdit() {
  state.editing = !state.editing;
  $('editor').hidden = !state.editing;
  $('doc').hidden = state.editing;
  $('doc-help').hidden = state.editing;
  $('edit').textContent = state.editing ? 'Done editing' : 'Edit text';
  if (state.editing) $('editor').focus();
  else renderDoc();
}

// ---------- Rendering ----------

function rerun() {
  report = check(state.text, PACKS, state.settings);
  renderAll();
}

function renderAll() {
  renderDoc();
  renderFindings();
  renderReadability();
  void renderSignoff();
}

function sevRank(s: Severity) {
  return s === 'high' ? 3 : s === 'medium' ? 2 : 1;
}

function renderDoc() {
  const doc = $('doc');
  doc.replaceChildren();
  $('image-note').hidden = !state.hasImages;
  const lines = splitLines(state.text);
  const inline = activeFindings().filter((f) => !f.missing && f.line >= 0 && f.end > f.start);

  lines.forEach((text, i) => {
    const li = h('li', { class: text ? '' : 'empty' });
    // One wrapper per line, so the line number column stays separate from the text.
    const body = h('span', { class: 'line' });
    const onLine = inline.filter((f) => f.line === i);
    const rewrites = onLine.filter((f) => state.rewrites[keyOf(f)] !== undefined);
    // Strongest severity per character, so overlapping findings show as one highlight.
    const sev: (Severity | undefined)[] = Array.from({ length: text.length }, () => undefined);
    const owner: (Finding | undefined)[] = Array.from({ length: text.length }, () => undefined);
    for (const f of onLine) {
      for (let c = f.start; c < Math.min(f.end, text.length); c++) {
        const cur = sev[c];
        if (!cur || sevRank(f.severity) > sevRank(cur)) {
          sev[c] = f.severity;
          owner[c] = f;
        }
      }
    }
    let c = 0;
    while (c < text.length) {
      const rw = rewrites.find((f) => f.start === c);
      if (rw) {
        body.append(h('del', {}, text.slice(rw.start, rw.end)), h('ins', {}, state.rewrites[keyOf(rw)] ?? ''));
        c = Math.max(rw.end, c + 1);
        continue;
      }
      const s = sev[c];
      const o = owner[c];
      let end = c + 1;
      while (end < text.length && sev[end] === s && !!owner[end] === !!o && !rewrites.some((f) => f.start === end)) end++;
      const chunk = text.slice(c, end);
      if (s && o) {
        const key = keyOf(o);
        body.append(
          h(
            'mark',
            {
              class: s,
              tabindex: '0',
              role: 'button',
              'aria-label': `${SEV_TEXT[s]} severity: ${o.title}. ${chunk}`,
              onclick: () => focusFinding(key),
              onkeydown: (e: Event) => {
                const k = (e as KeyboardEvent).key;
                if (k === 'Enter' || k === ' ') {
                  e.preventDefault();
                  focusFinding(key);
                }
              },
            },
            h('span', { class: 'sev-icon', 'aria-hidden': 'true' }, SEV_ICON[s]),
            chunk,
          ),
        );
      } else body.append(chunk);
      c = end;
    }
    li.append(body);
    doc.append(li);
  });
}

function focusFinding(key: string) {
  state.active = key;
  document.querySelectorAll('.finding.active').forEach((el) => el.classList.remove('active'));
  const card = document.querySelector<HTMLElement>(`.finding[data-key="${CSS.escape(key)}"]`);
  if (card) {
    card.classList.add('active');
    card.scrollIntoView({ block: 'nearest' });
    card.focus();
  }
}

function renderFindings() {
  const eff = effectiveReport();
  $('summary').textContent = eff.summary;
  const counts = $('counts');
  counts.replaceChildren(
    ...(['high', 'medium', 'low'] as Severity[]).map((s) =>
      h('span', { class: `badge ${s}` }, h('span', { 'aria-hidden': 'true' }, SEV_ICON[s]), `${eff.counts[s]} ${SEV_TEXT[s].toLowerCase()}`),
    ),
  );
  counts.append(h('span', { class: 'hint' }, `Packs run: ${report.packs.join(', ') || 'none'}`));

  const list = $('findings');
  list.replaceChildren();
  const isMissing = (f: Finding) => f.missing || f.check === 'prominence';
  const missing = eff.findings.filter(isMissing);
  const wording = eff.findings.filter((f) => !isMissing(f));
  if (missing.length) list.append(h('h3', { class: 'group-title' }, 'Missing or misplaced'), ...missing.map(card));
  if (wording.length) list.append(h('h3', { class: 'group-title' }, 'Wording to change'), ...wording.map(card));

  const dismissedKeys = Object.keys(state.dismissed);
  const box = $<HTMLDetailsElement>('dismissed');
  box.hidden = dismissedKeys.length === 0;
  box.querySelector('summary')!.textContent = `${dismissedKeys.length} dismissed`;
  $('dismissed-list').replaceChildren(
    ...report.findings
      .filter((f) => keyOf(f) in state.dismissed)
      .map((f) =>
        h(
          'li',
          {},
          `${f.title}. Reason: ${state.dismissed[keyOf(f)]}. `,
          h('button', { type: 'button', class: 'button quiet small', onclick: () => {
            delete state.dismissed[keyOf(f)];
            renderAll();
          } }, 'Restore'),
        ),
      ),
  );
}

function card(f: Finding): HTMLElement {
  const key = keyOf(f);
  const lines = splitLines(state.text);
  const where = f.missing ? (f.line >= 0 ? `Whole document (triggered by line ${f.line + 1})` : 'Whole document') : `Line ${f.line + 1}`;
  const rewrite = state.rewrites[key];
  const el = h(
    'article',
    { class: `finding ${f.severity}${state.active === key ? ' active' : ''}`, 'data-key': key, tabindex: '-1', 'aria-label': f.title },
    h('span', { class: `badge ${f.severity}` }, h('span', { 'aria-hidden': 'true' }, SEV_ICON[f.severity]), `${SEV_TEXT[f.severity]}`),
    h('h3', {}, f.title),
    h('p', { class: 'where' }, `${where}. Check: ${f.check.replace(/-/g, ' ')}. Rule ${f.ruleId}.`),
    f.match && f.line >= 0 ? h('blockquote', {}, lines[f.line] ?? f.match) : null,
    h('p', {}, h('span', { class: 'label' }, 'Why: '), f.explanation),
    h('p', {}, h('span', { class: 'label' }, 'Fix: '), f.suggestion),
    f.insert
      ? h('div', { class: 'insert' }, h('span', { class: 'label' }, 'Add this text: '), f.insert, ' ',
          h('button', { type: 'button', class: 'button quiet small', onclick: (e: Event) => copyText(f.insert ?? '', e.target as HTMLButtonElement) }, 'Copy'))
      : null,
    rewrite !== undefined ? h('p', { class: 'your-rewrite' }, h('span', { class: 'label' }, 'Your rewrite: '), rewrite || '(delete these words)') : null,
    h(
      'p',
      { class: 'source' },
      'Source: ',
      h('a', { href: f.source.url, target: '_blank', rel: 'noopener noreferrer' }, f.source.citation),
      `. Checked ${f.source.checked}.`,
    ),
  );

  const actions = h('div', { class: 'actions' });
  if (!f.missing && f.line >= 0 && f.end > f.start) {
    actions.append(
      h('button', { type: 'button', class: 'button secondary small', onclick: () => openRewrite(el, f) }, rewrite !== undefined ? 'Edit rewrite' : 'Rewrite'),
    );
    if (rewrite !== undefined) {
      actions.append(h('button', { type: 'button', class: 'button quiet small', onclick: () => {
        delete state.rewrites[key];
        renderAll();
      } }, 'Undo rewrite'));
    }
  }
  const selectId = `dismiss-${btoa(unescape(encodeURIComponent(key))).replace(/[^a-z0-9]/gi, '')}`;
  const select = h('select', { id: selectId }, ...DISMISS_REASONS.map((r) => h('option', { value: r }, r)));
  actions.append(
    h('label', { for: selectId, class: 'visually-hidden' }, 'Reason for dismissing'),
    select,
    h('button', { type: 'button', class: 'button quiet small', onclick: () => {
      state.dismissed[key] = select.value;
      renderAll();
    } }, 'Dismiss'),
  );
  el.append(actions);
  return el;
}

function openRewrite(el: HTMLElement, f: Finding) {
  const key = keyOf(f);
  if (el.querySelector('.rewrite')) return;
  const id = `rw-${Math.random().toString(36).slice(2)}`;
  const area = h('textarea', { id, rows: '2' });
  area.value = state.rewrites[key] ?? f.match;
  const box = h(
    'div',
    { class: 'rewrite' },
    h('label', { for: id }, `Replace "${f.match}" with`),
    area,
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'button small', onclick: () => {
        state.rewrites[key] = area.value.replace(/\n/g, ' ');
        renderAll();
        focusFinding(key);
      } }, 'Save rewrite'),
      h('button', { type: 'button', class: 'button quiet small', onclick: () => box.remove() }, 'Cancel'),
    ),
    h('p', { class: 'hint' }, 'Saved rewrites show as tracked changes in the Word download. Your original text is not changed.'),
  );
  el.querySelector('.actions')?.before(box);
  area.focus();
}

async function copyText(text: string, button: HTMLButtonElement) {
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied';
  } catch {
    button.textContent = 'Select and copy by hand';
  }
}

function renderReadability() {
  const r = report.readability;
  const hard = r.hardSentences.length
    ? [h('ul', {}, ...r.hardSentences.map((s) => h('li', {}, `Line ${s.line + 1}: a ${s.words}-word sentence. Consider splitting it.`)))]
    : [];
  $('readability').replaceChildren(
    h('h3', {}, `Readability: ${r.score} out of 100`),
    h('p', {}, `${r.label}. Average sentence length ${r.averageSentenceLength} words.`),
    ...hard,
    h('p', { class: 'hint' }, 'Flesch reading ease. A guide to help copy meet the FCA Consumer Duty expectation that people understand it, not a rule.'),
  );
}

// ---------- Exports ----------

function revisions() {
  return activeFindings()
    .filter((f) => state.rewrites[keyOf(f)] !== undefined)
    .map((f) => ({ line: f.line, start: f.start, end: f.end, replacement: state.rewrites[keyOf(f)] ?? '' }));
}

function fileBase() {
  return (state.title || 'copy').replace(/\.[a-z]+$/i, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'copy';
}

async function exportDocx() {
  const btn = $<HTMLButtonElement>('export-docx');
  btn.disabled = true;
  try {
    const { docxBlob } = await import('../../src/export/docx.js');
    download(`${fileBase()}.promoproof.docx`, await docxBlob(state.text, effectiveReport(), { revisions: revisions() }), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  } finally {
    btn.disabled = false;
  }
}

// ---------- Sign-off ----------

const log = () => state.logs[state.docId] ?? [];

async function renderSignoff() {
  const entries = log();
  const hash = await sha256(normalise(state.text));
  const next = nextStage(entries, hash);
  const approvedNow = entries.filter((e) => e.documentHash === hash && e.decision === 'approve').map((e) => e.stage);
  $('stages').replaceChildren(
    ...STAGES.map((s) => {
      const done = next === 'done' || (approvedNow.includes(s) && STAGES.indexOf(s) < STAGES.indexOf(next as Stage));
      const current = next === s;
      return h('li', { class: done ? 'done' : current ? 'current' : '', 'aria-current': current ? 'step' : false },
        `${done ? '✓ ' : ''}${STAGE_TEXT[s]}${done ? ' approved' : current ? ': next' : ''}`);
    }),
  );
  $('next-stage').textContent = next === 'done' ? 'All three stages have approved this version.' : `Recording the ${STAGE_TEXT[next].toLowerCase()} decision.`;
  $('signoff').querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled = next === 'done';

  const result = await verifyLog(entries, state.text);
  const changed = $('changed-note');
  const lastApproval = [...entries].reverse().find((e) => e.decision === 'approve');
  changed.hidden = !lastApproval || result.matchesLastApproval;
  if (lastApproval && !result.matchesLastApproval) {
    changed.textContent = `Changed after approval. This text no longer matches the version ${STAGE_TEXT[lastApproval.stage].toLowerCase()} approved at ${new Date(lastApproval.timestamp).toLocaleString()}. It needs sign-off again.`;
  }

  const status = $('log-status');
  status.replaceChildren();
  if (entries.length) {
    status.append(
      result.intact
        ? h('span', { class: 'ok-text' }, '✓ Log intact: every entry matches its fingerprint and links to the one before it.')
        : h('span', { class: 'bad-text' }, `Log problem: ${result.problems.filter((p) => p.startsWith('Entry')).join(' ')}`),
    );
  }
  $('log').replaceChildren(
    ...entries.map((e) =>
      h(
        'li',
        {},
        h('strong', {}, `${STAGE_TEXT[e.stage]}: ${DECISIONS.find((d) => d[0] === e.decision)?.[1] ?? e.decision}`),
        ` by ${e.reviewer}, ${e.role}, ${new Date(e.timestamp).toLocaleString()}. Version ${e.documentVersion}. Findings at review: ${e.findings.high} high, ${e.findings.medium} medium, ${e.findings.low} low.`,
        e.comments ? h('div', {}, `Comments: ${e.comments}`) : null,
        h('div', { class: 'fingerprint' }, `Document ${e.documentHash.slice(0, 16)}... Entry ${e.entryHash.slice(0, 16)}...`),
      ),
    ),
  );
}

async function onSignoff(e: Event) {
  e.preventDefault();
  const err = $('signoff-error');
  err.textContent = '';
  const hash = await sha256(normalise(state.text));
  const next = nextStage(log(), hash);
  if (next === 'done') return;
  const val = (id: string) => $<HTMLInputElement>(id).value.trim();
  try {
    state.logs[state.docId] = await addApproval(log(), state.text, effectiveReport(), {
      stage: next,
      reviewer: val('reviewer'),
      role: val('role'),
      decision: (readChecked('decision')[0] ?? 'approve') as Decision,
      comments: val('comments') || undefined,
      firstUse: val('first-use') || undefined,
      lastUse: val('last-use') || undefined,
    });
    save('logs', state.logs);
    for (const id of ['reviewer', 'role', 'comments']) $<HTMLInputElement>(id).value = '';
    await renderSignoff();
  } catch (x) {
    err.textContent = (x as Error).message;
  }
}

async function exportPdf() {
  const { approvalLogPdf } = await import('../../src/export/approval-pdf.js');
  const pdf = approvalLogPdf(log(), await verifyLog(log(), state.text), state.title);
  download(`${fileBase()}.approval-log.pdf`, pdf.output('arraybuffer'), 'application/pdf');
}

async function exportCsv() {
  download(`${fileBase()}.approval-log.csv`, logToCsv(log()), 'text/csv');
}

let clearArmed = false;
function clearLog() {
  const btn = $('clear-log');
  if (!clearArmed) {
    clearArmed = true;
    btn.textContent = 'Select again to clear the log for this document';
    setTimeout(() => {
      clearArmed = false;
      btn.textContent = 'Clear this log';
    }, 4000);
    return;
  }
  clearArmed = false;
  btn.textContent = 'Clear this log';
  delete state.logs[state.docId];
  save('logs', state.logs);
  void renderSignoff();
}

// ---------- Start ----------

async function start() {
  setupStatic();
  $('log-limits').textContent = LOG_LIMITS;
  loadSample(first.id);
  $('file-status').textContent = '';
}

void start();
