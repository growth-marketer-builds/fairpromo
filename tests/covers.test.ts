import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/core/index.js';

// The front page names every set of rules PromoProof checks. This keeps that list in step with the rules.
const NAMED: Record<string, string> = {
  'uk-fca': '<b>FCA</b> UK',
  'uk-fca-credit': '<b>FCA credit</b> UK',
  'us-credit': '<b>Regulation Z</b> US credit',
  'us-sec': '<b>SEC</b> US',
  'us-finra': '<b>FINRA</b> US',
  'eu-mica': '<b>MiCA</b> EU',
  'au-asic': '<b>ASIC</b> Australia',
  'sg-mas': '<b>MAS</b> Singapore',
  'hk-sfc': '<b>SFC</b> Hong Kong',
  'ca-ciro': '<b>CIRO and CSA</b> Canada',
  'saudi-cma': '<b>CMA</b> Saudi Arabia',
  uae: '<b>VARA, DFSA, FSRA</b> UAE',
  'ai-and-advertising-claims': '<b>AI claims</b> every market',
};

describe('the rules named on the front page', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
  const list = html.slice(html.indexOf('id="covers-list"'), html.indexOf('</ul>', html.indexOf('id="covers-list"')));

  it('names every rule pack, and nothing that is not one', () => {
    expect(Object.keys(NAMED).sort()).toEqual(PACKS.map((p) => p.id).sort());
    for (const id of Object.keys(NAMED)) expect(list, id).toContain(NAMED[id]);
    expect(list.match(/<li/g)?.length).toBe(PACKS.length);
    for (const id of Object.keys(NAMED)) expect(list, id).toContain(`data-pack="${id}"`);
  });

  it('counts the markets beyond the UK the same way everywhere', () => {
    const countries = new Set(PACKS.flatMap((p) => p.jurisdictions).filter((j) => j !== 'ALL' && j !== 'GB'));
    // The EU counts as one market, the way the page and README count it.
    const eu = PACKS.find((p) => p.id === 'eu-mica')!.jurisdictions;
    const markets = [...countries].filter((c) => !eu.includes(c)).length + 1;
    expect(html).toContain(`starter rules for ${markets} more markets`);
    const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
    expect(readme).toContain(`starter rules for ${['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][markets]} more markets`);
  });
});
