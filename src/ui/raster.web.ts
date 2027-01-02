import type { RefObject } from 'react';
import type Svg from 'react-native-svg';

/**
 * A browser draws a picture of an SVG without the page's fonts, so the ones it
 * uses are packed inside it first.
 */
export async function raster(ref: RefObject<Svg | null>, width: number, height: number): Promise<string | null> {
  try {
    const on = (ref.current as unknown as { elementRef?: { current: SVGSVGElement | null } } | null)?.elementRef?.current;
    if (!on) return null;
    const svg = on.cloneNode(true) as SVGSVGElement, style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', String(width)); svg.setAttribute('height', String(height));
    style.textContent = await faces(new Set([...svg.querySelectorAll('text')].map((t) => (t.style.fontFamily || t.getAttribute('font-family') || '').replace(/["']/g, ''))));
    svg.insertBefore(style, svg.firstChild);
    const img = new window.Image(), canvas = document.createElement('canvas');
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    await img.decode();
    canvas.width = width; canvas.height = height;
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png').split(',')[1] ?? null;
  } catch { return null; }
}

async function faces(names: Set<string>) {
  const rules = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } }).filter((r): r is CSSFontFaceRule => r instanceof CSSFontFaceRule);
  const list = await Promise.all(rules.map(async (r) => {
    const name = r.style.getPropertyValue('font-family').replace(/["']/g, ''), url = /url\(["']?([^"')]+)/.exec(r.style.getPropertyValue('src'))?.[1];
    if (!url || !names.has(name)) return '';
    const data = url.startsWith('data:') ? url : await pack(new URL(url, document.baseURI).href);
    return `@font-face{font-family:"${name}";src:url(${data})}`;
  }));
  return list.join('');
}
const pack = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(blob); });
};
