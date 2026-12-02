// Reads an uploaded file into plain text, entirely in the browser. Nothing is sent anywhere.

export interface Parsed {
  text: string;
  /** True when the file holds images, whose text PromoProof cannot read. */
  hasImages: boolean;
}

export const ACCEPT = '.txt,.md,.html,.htm,.docx,.pdf';

export async function parseFile(file: File): Promise<Parsed> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.docx')) return parseDocx(await file.arrayBuffer());
  if (name.endsWith('.pdf')) return parsePdf(await file.arrayBuffer());
  if (name.endsWith('.html') || name.endsWith('.htm')) return parseHtml(await file.text());
  if (name.endsWith('.txt') || name.endsWith('.md')) return { text: await file.text(), hasImages: false };
  throw new Error('PromoProof reads .txt, .md, .html, .docx and .pdf files.');
}

async function parseDocx(arrayBuffer: ArrayBuffer): Promise<Parsed> {
  // mammoth is CommonJS, so its functions live on the default export.
  const mammoth = (await import('mammoth')).default;
  const [{ value: text }, { value: html }] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer }),
    mammoth.convertToHtml({ arrayBuffer }),
  ]);
  return { text: text.replace(/\n{3,}/g, '\n\n').trim(), hasImages: /<img\b/i.test(html) };
}

const BLOCK = 'p,div,li,h1,h2,h3,h4,h5,h6,br,tr,section,article,header,footer,blockquote';

export function parseHtml(html: string): Parsed {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,noscript,template').forEach((el) => el.remove());
  const hasImages = doc.querySelector('img,svg,picture,video') !== null;
  doc.querySelectorAll(BLOCK).forEach((el) => el.append('\n'));
  const text = (doc.body?.textContent ?? '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { text, hasImages };
}

async function parsePdf(data: ArrayBuffer): Promise<Parsed> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.min.mjs', document.baseURI).href;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(data) }).promise;
  const pages: string[] = [];
  let hasImages = false;
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    let line = '';
    const lines: string[] = [];
    for (const item of content.items) {
      if (!('str' in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        lines.push(line.trim());
        line = '';
      }
    }
    if (line.trim()) lines.push(line.trim());
    pages.push(lines.join('\n'));
    if (!hasImages) {
      const ops = await page.getOperatorList();
      hasImages = ops.fnArray.some((fn) => fn === pdfjs.OPS.paintImageXObject || fn === pdfjs.OPS.paintInlineImageXObject);
    }
  }
  return { text: pages.join('\n\n').replace(/\n{3,}/g, '\n\n').trim(), hasImages };
}
