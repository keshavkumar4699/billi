/** Turns drawings into SVG text, so scripts can make pictures of her. */
import type { Art } from '../src/cat/draw.ts';

let ids = 0;
export function toSvg(art: Art): string {
  return art.map((n) => {
    if (!n) return '';
    const o = n.k !== 'g' && n.k !== 't' && n.o !== undefined ? ` opacity="${n.o}"` : '';
    switch (n.k) {
      case 'p':
        return `<path d="${n.d}" fill="${n.f ?? 'none'}"${n.s ? ` stroke="${n.s}" stroke-width="${n.w}" stroke-linecap="${n.cap ?? 'round'}" stroke-linejoin="round"` : ''}${n.dash ? ` stroke-dasharray="${n.dash}"` : ''}${n.off ? ` stroke-dashoffset="${n.off}"` : ''}${o}/>`;
      case 'c':
        return `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.f ?? 'none'}"${n.s ? ` stroke="${n.s}" stroke-width="${n.w}"` : ''}${o}/>`;
      case 'e':
        return `<ellipse cx="${n.x}" cy="${n.y}" rx="${n.rx}" ry="${n.ry}" fill="${n.f ?? 'none'}"${o}/>`;
      case 't':
        return `<text x="${n.x}" y="${n.y}" font-size="${n.size}" font-weight="700" font-family="'Baloo 2', sans-serif" text-anchor="middle" fill="${n.f}">${n.text}</text>`;
      case 'g': {
        const inner = toSvg(n.c);
        const attrs = `${n.t ? ` transform="${n.t}"` : ''}${n.o !== undefined ? ` opacity="${n.o}"` : ''}`;
        if (!n.clip) return `<g${attrs}>${inner}</g>`;
        const id = `c${ids++}`;
        return `<g${attrs}><clipPath id="${id}"><path d="${n.clip}"/></clipPath><g clip-path="url(#${id})">${inner}</g></g>`;
      }
    }
  }).join('');
}
