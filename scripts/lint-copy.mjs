// Checks the repository's own copy against the house style in CONTRIBUTING.md:
// no em or en dashes, no hype words in prose, and never calling a communication "compliant".
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { load as loadYaml } from 'js-yaml';

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && /\.(md|ya?ml|ts|mjs|js|html|css|json|txt)$/.test(f))
  .filter((f) => f !== 'package-lock.json' && f !== 'scripts/lint-copy.mjs');

// Rule packs, tests and the bench's sample ads quote the words they look for, so hype words are only
// checked in prose and UI.
const HYPE = [
  'revolutionary', 'game-changing', 'game changer', 'cutting-edge', 'seamless', 'seamlessly', 'robust',
  'leverage', 'unlock', 'supercharge', 'effortless', 'world-class', 'best-in-class', 'delve', 'elevate',
  'empower', 'streamline', 'next-generation', 'blazing', 'magic', 'magical',
];
const hypeRe = new RegExp(`\\b(${HYPE.join('|')})\\b`, 'i');
const proseOnly = (f) => !f.startsWith('packs/') && !f.startsWith('tests/') && !f.startsWith('bench/blind/') && !f.startsWith('bench/cases/');
// Quoting the word, as in the rule never to say "compliant", is allowed.
const saysCompliant = (line) =>
  /\bcompliant\b/i.test(line) && !/\b(not|never|non)\b|n't|non-compliant|"compliant"/i.test(line);

const problems = [];
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const at = `${file}:${i + 1}`;
    if (/[\u2013\u2014]/.test(line)) problems.push(`${at} has an em or en dash`);
    if (proseOnly(file)) {
      const m = line.match(hypeRe);
      if (m) problems.push(`${at} uses the hype word "${m[1]}"`);
    }
    // In rule packs the official source quotes are checked by people, not here. What PromoProof
    // itself tells users (titles, explanations, fixes and inserts) is checked below.
    if (!file.startsWith('packs/') && saysCompliant(line)) problems.push(`${at} says "compliant".`);
  });
}

for (const file of files.filter((f) => f.startsWith('packs/') && f.endsWith('.yaml'))) {
  const pack = loadYaml(readFileSync(file, 'utf8'));
  for (const rule of pack.rules ?? []) {
    for (const field of ['title', 'explanation', 'fix', 'insert']) {
      if (rule[field] && saysCompliant(rule[field])) problems.push(`${file} ${rule.id} ${field} says "compliant".`);
    }
  }
}

if (problems.length) {
  console.error(`Copy check failed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Copy check passed on ${files.length} files.`);
