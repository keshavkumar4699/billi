import type { RefObject } from 'react';
import type Svg from 'react-native-svg';

/** Turns a drawing on screen into a PNG, as base64 without its header. Null when the phone can't. */
export const raster = (ref: RefObject<Svg | null>, width: number, height: number) => new Promise<string | null>((ok) => {
  const late = setTimeout(() => ok(null), 4000);
  try { ref.current?.toDataURL((png) => { clearTimeout(late); ok(png.replace(/\s/g, '')); }, { width, height }); } catch { clearTimeout(late); ok(null); }
});
