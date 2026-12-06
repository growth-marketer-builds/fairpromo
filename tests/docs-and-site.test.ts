import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PACKS } from '../src/core/index.js';

describe('rule counts in the docs match the built packs', () => {
  it('docs/packs.md headings', () => {
    const doc = readFileSync('docs/packs.md', 'utf8');
    const found = [...doc.matchAll(/^## `([^`]+)` \((\d+) rules\)/gm)].map((m) => [m[1], Number(m[2])] as const);
    expect(found.map(([id]) => id).sort()).toEqual(PACKS.map((p) => p.id).sort());
    for (const [id, n] of found) expect(n, id).toBe(PACKS.find((p) => p.id === id)!.rules.length);
  });
  it('README pack table', () => {
    const readme = readFileSync('README.md', 'utf8');
    const rows = [...readme.matchAll(/^\| \[`([^`]+)`\][^|]*\|[^|]*\| (\d+) \|/gm)].map((m) => [m[1], Number(m[2])] as const);
    expect(rows.length).toBe(PACKS.length);
    for (const [id, n] of rows) expect(n, id).toBe(PACKS.find((p) => p.id === id)!.rules.length);
  });
  it('README total', () => {
    const total = PACKS.reduce((n, p) => n + p.rules.length, 0);
    expect(readFileSync('README.md', 'utf8')).toContain(`${total} rules across`);
  });
});

describe('the demo page only connects to itself and the three AI companies', () => {
  const html = readFileSync('site/index.html', 'utf8');
  const csp = /http-equiv="Content-Security-Policy"\s+content="([^"]*)"/.exec(html)?.[1] ?? '';
  const directive = (name: string) => (csp.split(';').map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name) ?? []).slice(1);
  it('has a policy', () => expect(csp).not.toBe(''));
  it('connect-src allows self and only the three AI hosts', () => {
    expect(directive('connect-src').sort()).toEqual(["'self'", 'https://api.anthropic.com', 'https://api.openai.com', 'https://generativelanguage.googleapis.com'].sort());
  });
  it('does not allow wildcards or plain http anywhere', () => {
    expect(csp).not.toMatch(/\*|http:|data:[^;]*connect/);
    expect(directive('default-src')).toEqual(["'self'"]);
    expect(directive('script-src')).toEqual(["'self'"]);
  });
});
