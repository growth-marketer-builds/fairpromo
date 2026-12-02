import { describe, expect, it } from 'vitest';
import { check, PACKS, packsForCountries } from '../src/core/index.js';
import type { CheckSettings } from '../src/core/types.js';

const base: CheckSettings = {
  contentType: 'landing-page',
  audience: 'retail',
  countries: ['GB'],
  excludedCountries: [],
  channels: ['website'],
  packs: ['ai-and-advertising-claims'],
};

function ids(text: string): string[] {
  return check(text, PACKS, base).findings.map((f) => f.ruleId);
}

describe('ai-and-advertising-claims', () => {
  it('runs for every market', () => {
    const all = PACKS.map((p) => p.id);
    for (const c of ['GB', 'US', 'FR', 'SG']) expect(packsForCountries([c], all)).toContain('ai-and-advertising-claims');
  });

  it('flags AI forecasts once, not twice', () => {
    const found = ids('Expert AI-driven forecasts for every stock you own.');
    expect(found).toContain('ai-and-advertising-claims/ai-forecasts');
    expect(found).not.toContain('ai-and-advertising-claims/ai-use-proof');
    expect(ids('Our AI predicts market moves before they happen.')).toContain('ai-and-advertising-claims/ai-forecasts');
  });

  it('flags first and only AI claims', () => {
    expect(ids('The first regulated AI financial advisor.')).toContain('ai-and-advertising-claims/first-or-only-ai');
    expect(ids("The UK's only AI-powered pension app.")).toContain('ai-and-advertising-claims/first-or-only-ai');
  });

  it('flags AI money promises', () => {
    expect(ids('Let our AI trade for you while you sleep.')).toContain('ai-and-advertising-claims/ai-money-claims');
    expect(ids('Passive income with our trading bots.')).toContain('ai-and-advertising-claims/ai-money-claims');
  });

  it('flags exaggerated capability', () => {
    expect(ids('Our assistant is 100% accurate and never wrong.')).toContain('ai-and-advertising-claims/ai-capability');
    expect(ids('It replaces your financial adviser.')).toContain('ai-and-advertising-claims/ai-capability');
  });

  it('asks for proof of plain AI claims and ignores copy without AI', () => {
    expect(ids('An AI-powered budgeting app.')).toContain('ai-and-advertising-claims/ai-use-proof');
    expect(ids('A budgeting app that sorts your spending for you.')).toEqual([]);
  });
});

describe('ai-and-advertising-claims: launch review fixes', () => {
  it('flags a model that predicts winners with words in between', () => {
    expect(ids('Our machine learning model predicts which stocks will outperform.')).toContain('ai-and-advertising-claims/ai-forecasts');
  });
});

describe('ai-claims: third final review', () => {
  it('catches an AI adviser that never makes mistakes', () => {
    const found = check('Meet our AI financial adviser that never makes mistakes.', PACKS, {
      contentType: 'landing-page', audience: 'retail', countries: ['GB'], excludedCountries: [], channels: ['website'], packs: ['ai-and-advertising-claims'],
    }).findings.map((f) => f.ruleId);
    expect(found).toContain('ai-and-advertising-claims/ai-capability');
  });
});
