import { rowCounter } from './pace.ts';
import type { Beat } from './types.ts';

/** One printed page: the beats from `from` up to, but not including, `to`. */
export type Page = { from: number; to: number };
export type Sheet = {
  width: number; height: number; size: number; line: number;
  /** Lines the chapter's title takes on its first page. */
  head?: number;
  /** A poem keeps its lines, and isn't indented. */
  verse?: boolean;
};

/** The paragraphs on a page. A page that begins inside a paragraph isn't indented. */
export function paragraphs(beats: Beat[], page: Page): { beats: number[]; fresh: boolean }[] {
  // Books kept before paragraphs were marked get one for every beat.
  const marked = beats.some((b) => b.para), out: { beats: number[]; fresh: boolean }[] = [];
  for (let i = page.from; i < page.to; i++) {
    const fresh = !marked || !!beats[i].para;
    if (fresh || !out.length) out.push({ beats: [i], fresh }); else out[out.length - 1].beats.push(i);
  }
  return out;
}

/** What a page holds as plain text, one line for each paragraph, with the indent a printer gives it. */
function pageText(beats: Beat[], page: Page, verse?: boolean): string {
  const dent = verse ? '' : 'mn ', join = verse ? '\n' : ' ';
  return paragraphs(beats, page).map((p, i) => `${verse && i ? '\n' : ''}${p.fresh ? dent : ''}${p.beats.map((b) => beats[b].text.replace(/\n/g, `\n${dent}`)).join(join)}`).join('\n');
}
export const pageRows = (beats: Beat[], page: Page, s: Sheet) => rowCounter(pageText(beats, page, s.verse), s.width)(s.size) + (page.from === 0 ? s.head ?? 0 : 0);

/** Lays a chapter out as a printed book: as many whole beats on each page as fit, and never a page that has to scroll. */
export function layPages(beats: Beat[], s: Sheet): Page[] {
  const room = Math.floor(s.height / s.line), out: Page[] = [];
  for (let from = 0; from < beats.length;) {
    let to = from + 1;
    while (to < beats.length && pageRows(beats, { from, to: to + 1 }, s) <= room) to++;
    out.push({ from, to });
    from = to;
  }
  return out.length ? out : [{ from: 0, to: 0 }];
}
export const pageWith = (pages: Page[], beat: number) => Math.max(0, pages.findIndex((p) => beat < p.to) === -1 ? pages.length - 1 : pages.findIndex((p) => beat < p.to));
