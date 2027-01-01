/** Writes a small PDF by hand, so the tests don't need a file. Each page is a list of [x, y, size, text]. */
export type Ink = [x: number, y: number, size: number, text: string];
export function paper(pages: Ink[][], info = '', marks: [title: string, page: number][] = []): Uint8Array {
  const esc = (s: string) => s.replace(/[\\()]/g, '\\$&').replace(/[‘’“”—]/g, (c) => ({ '‘': '\\221', '’': '\\222', '“': '\\223', '”': '\\224', '—': '\\227' })[c]!);
  const objects: string[] = [], add = (s: string) => objects.push(s), first = 5;
  const pageId = (i: number) => first + i * 2, outline = first + pages.length * 2;
  add(`<< /Type /Catalog /Pages 2 0 R${marks.length ? ` /Outlines ${outline} 0 R` : ''} >>`);
  add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageId(i)} 0 R`).join(' ')}] >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  add(`<< ${info} >>`);
  pages.forEach((ink, i) => {
    const body = ink.map(([x, y, size, text]) => `BT /F1 ${size} Tf ${x} ${y} Td (${esc(text)}) Tj ET`).join('\n');
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 595] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageId(i) + 1} 0 R >>`);
    add(`<< /Length ${body.length} >>\nstream\n${body}\nendstream`);
  });
  if (marks.length) {
    add(`<< /Type /Outlines /First ${outline + 1} 0 R /Last ${outline + marks.length} 0 R /Count ${marks.length} >>`);
    marks.forEach(([title, page], i) => add(`<< /Title (${esc(title)}) /Parent ${outline} 0 R /Dest [${pageId(page)} 0 R /Fit]${i ? ` /Prev ${outline + i} 0 R` : ''}${i < marks.length - 1 ? ` /Next ${outline + i + 2} 0 R` : ''} >>`));
  }
  let out = '%PDF-1.4\n';
  const at = objects.map((o, i) => { const here = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return here; }), table = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${table}\n%%EOF`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
