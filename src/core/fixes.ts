import { splitLines } from './engine.js';

/** A rewrite the writer accepted: replace [start, end) on a line with new text. */
export interface Revision {
  line: number;
  start: number;
  end: number;
  replacement: string;
}

/** Text the writer added, such as a risk warning. `after` is the line it goes below, -1 for the top. */
export interface Addition {
  after: number;
  text: string;
}

/**
 * The rewrites that are applied, in line and start order. When two overlap, the one that starts first
 * wins. The page, the Word file and the signed text all use this, so they always agree.
 */
export function keepRevisions(revisions: Revision[]): Revision[] {
  const kept: Revision[] = [];
  for (const r of [...revisions].sort((a, b) => a.line - b.line || a.start - b.start)) {
    if (r.line < 0 || r.end < r.start) continue;
    if (!kept.some((k) => k.line === r.line && r.start < k.end && k.start < r.end)) kept.push(r);
  }
  return kept;
}

/** The copy with the writer's rewrites and additions in it. lineMap gives each old line's new index. */
export function applyFixes(text: string, revisions: Revision[], additions: Addition[]): { text: string; lineMap: number[] } {
  const lines = splitLines(text);
  const kept = keepRevisions(revisions);
  const out: string[] = [];
  const lineMap: number[] = [];
  const pushAdds = (at: number) => {
    for (const a of additions) if (a.after === at) out.push(a.text);
  };
  pushAdds(-1);
  lines.forEach((original, i) => {
    let line = original;
    for (const r of kept.filter((k) => k.line === i).reverse()) line = line.slice(0, r.start) + r.replacement + line.slice(Math.min(r.end, line.length));
    lineMap[i] = out.length;
    out.push(line);
    pushAdds(i);
  });
  return { text: out.join('\n'), lineMap };
}
