import {
  CommentRangeEnd,
  CommentRangeStart,
  CommentReference,
  DeletedTextRun,
  Document,
  InsertedTextRun,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import type { ICommentOptions, ParagraphChild } from 'docx';
import { insertAfterLine, longDate, splitLines } from '../core/engine.js';
import type { Finding, Report } from '../core/types.js';

/** A rewrite the user accepted: replace [start, end) on a line with new text, as a tracked change. */
export interface Revision {
  line: number;
  start: number;
  end: number;
  replacement: string;
}

export interface DocxOptions {
  /** Accepted rewrites, shown as tracked deletions and insertions. */
  revisions?: Revision[];
  /** Add each missing required element (risk warnings, legends) as a tracked insertion. Default true. */
  insertMissing?: boolean;
  /** Name shown on the tracked changes and comments. Default "PromoProof". */
  author?: string;
  date?: Date;
  /** Findings the writer has already fixed in this draft. Their comments say so instead of asking for a fix. */
  resolved?: (f: Finding) => boolean;
}

const SEV = { high: 'Must fix', medium: 'Should fix', low: 'Check' } as const;

function commentText(f: Finding, resolved: boolean, inserted: boolean): string[] {
  const source = `Rule ${f.ruleId}. Source: ${f.source.citation}, ${f.source.url} (checked ${longDate(f.source.checked)}).`;
  if (resolved) return [`Fixed in this draft: ${f.title}`, `Why it was flagged: ${f.explanation}`, source];
  return [
    `${SEV[f.severity]}: ${f.title}`,
    `Why: ${f.explanation}`,
    `Suggested fix: ${f.suggestion}`,
    ...(f.insert && !f.missing ? [`Use this wording: ${f.insert}`] : []),
    ...(inserted ? ['PromoProof added the wording here as a tracked change. Accept it, or reject it and fix this another way.'] : []),
    ...(f.also ?? []).map((a) => `Also breaks ${a.source.citation}: ${a.title}. ${a.source.url}`),
    source,
  ];
}


/**
 * Builds the Word document. Every finding becomes a comment on the flagged words. Accepted rewrites
 * become tracked deletions and insertions, and missing required text is added as a tracked insertion
 * so legal can accept or reject each change in Word.
 */
export function buildDocx(text: string, report: Report, options: DocxOptions = {}): Document {
  const author = options.author ?? 'PromoProof';
  const date = (options.date ?? new Date()).toISOString();
  const lines = splitLines(text);
  let nextId = 1;
  const comments: ICommentOptions[] = [];

  function addComment(paragraphs: string[]): number {
    const id = nextId++;
    comments.push({ id, author, initials: 'PP', date: new Date(date), children: paragraphs.map((p) => new Paragraph(p)) });
    return id;
  }

  // The first comment carries the summary and the disclaimer, so every export has it.
  const summaryId = addComment([report.summary, report.disclaimer]);

  const revisions = dropOverlaps((options.revisions ?? []).filter((r) => r.line >= 0 && r.end >= r.start));
  // Findings that come with text to add (a risk warning, a legend) get their own inserted paragraph.
  // The rest are comments on the exact words flagged.
  const isInline = (f: Finding) => !f.missing && f.line >= 0 && f.end > f.start;
  const inline = report.findings.filter(isInline);
  const lineLevel = report.findings.filter((f) => !isInline(f));
  const insertMissing = options.insertMissing ?? true;
  const resolved = options.resolved ?? (() => false);

  // Missing elements go after the line that triggered them, or at the top for whole-document findings.
  const insertsAfter = new Map<number, Finding[]>();
  for (const f of lineLevel) {
    const key = insertAfterLine(f, lines[0]);
    insertsAfter.set(key, [...(insertsAfter.get(key) ?? []), f]);
  }

  const paragraphs: Paragraph[] = [];
  const insertParagraphs = (key: number) => {
    for (const f of insertsAfter.get(key) ?? []) {
      const inserted = insertMissing && !!f.insert;
      const id = addComment(commentText(f, resolved(f), inserted && !resolved(f)));
      const children: ParagraphChild[] = [new CommentRangeStart(id)];
      if (inserted) children.push(new InsertedTextRun({ text: f.insert, id: nextId++, author, date }));
      children.push(new CommentRangeEnd(id), new TextRun({ children: [new CommentReference(id)] }));
      paragraphs.push(new Paragraph({ children }));
    }
  };

  insertParagraphs(-1);
  lines.forEach((lineText, i) => {
    const children = lineChildren(
      lineText,
      inline.filter((f) => f.line === i).map((f) => ({ f, id: addComment(commentText(f, resolved(f), false)) })),
      revisions.filter((r) => r.line === i),
      () => nextId++,
      author,
      date,
    );
    if (i === 0) {
      children.unshift(new CommentRangeStart(summaryId));
      children.push(new CommentRangeEnd(summaryId), new TextRun({ children: [new CommentReference(summaryId)] }));
    }
    paragraphs.push(new Paragraph({ children }));
    insertParagraphs(i);
  });

  return new Document({
    creator: 'PromoProof',
    lastModifiedBy: 'PromoProof',
    title: 'PromoProof pre-check',
    description: `${report.summary} ${report.disclaimer}`,
    comments: { children: comments },
    sections: [{ children: paragraphs }],
  });
}

function lineChildren(
  lineText: string,
  flagged: { f: Finding; id: number }[],
  revisions: Revision[],
  newId: () => number,
  author: string,
  date: string,
): ParagraphChild[] {
  const cuts = new Set<number>([0, lineText.length]);
  for (const { f } of flagged) cuts.add(f.start).add(Math.min(f.end, lineText.length));
  for (const r of revisions) cuts.add(r.start).add(Math.min(r.end, lineText.length));
  const points = [...cuts].sort((a, b) => a - b);
  const out: ParagraphChild[] = [];

  const insertionsAt = (pos: number) => {
    for (const r of revisions) {
      if (Math.min(r.end, lineText.length) === pos && r.replacement) {
        out.push(new InsertedTextRun({ text: r.replacement, id: newId(), author, date }));
      }
    }
  };

  for (let k = 0; k < points.length; k++) {
    const pos = points[k] ?? 0;
    // Close comments that end here, then add any rewrite that ends here, then open new comments.
    for (const { f, id } of flagged) {
      if (Math.min(f.end, lineText.length) === pos && f.start < pos) {
        out.push(new CommentRangeEnd(id), new TextRun({ children: [new CommentReference(id)] }));
      }
    }
    insertionsAt(pos);
    for (const { f, id } of flagged) if (f.start === pos) out.push(new CommentRangeStart(id));
    const next = points[k + 1];
    if (next === undefined) break;
    const segment = lineText.slice(pos, next);
    if (!segment) continue;
    const deleted = revisions.some((r) => r.start <= pos && next <= r.end);
    out.push(deleted ? new DeletedTextRun({ text: segment, id: newId(), author, date }) : new TextRun(segment));
  }
  return out;
}

function dropOverlaps(revisions: Revision[]): Revision[] {
  const kept: Revision[] = [];
  for (const r of [...revisions].sort((a, b) => a.line - b.line || a.start - b.start)) {
    if (!kept.some((k) => k.line === r.line && r.start < k.end && k.start < r.end)) kept.push(r);
  }
  return kept;
}

/** Word file as bytes, for the command line. */
export async function docxBuffer(text: string, report: Report, options?: DocxOptions): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toArrayBuffer(buildDocx(text, report, options)));
}

/** Word file as a Blob, for the browser. */
export function docxBlob(text: string, report: Report, options?: DocxOptions): Promise<Blob> {
  return Packer.toBlob(buildDocx(text, report, options));
}
