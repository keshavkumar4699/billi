import { C } from '../theme.ts';
import { fill, type Art } from './draw.ts';
import { block } from './scenery/craft.ts';
import { canal } from './scenery/canal.ts';
import { library } from './scenery/library.ts';
import { AIRS } from './scenery/outside.ts';
import { page } from './scenery/page.ts';
import { doorway, room, wallOf } from './scenery/room.ts';
import { shelter } from './scenery/shelter.ts';
import { counter, shop } from './scenery/shop.ts';
import { yard } from './scenery/yard.ts';
import type { SetId } from './scenes.ts';

export type Weather = 'clear' | 'rain' | 'summer' | 'winter' | 'spring';
/** What the static scenery depends on. Everything that moves is a prop. */
export type SetLook = {
  weather: Weather; night: boolean;
  /** With `night`: the last of the daylight is still in the window. */
  dusk?: boolean;
  /** Leaves the window and the picture out, where a page title goes. */
  plain?: boolean;
  /** Leaves the pictures out, where buttons hang on the wall. */
  bare?: boolean;
};
/** A place behind her, and what stands in front of her. */
export type Place = { back: Art; front: Art };

const NOTHING: Art = [];
/** Her places. Each is drawn in a file of its own in `scenery`, in layers of one colour, wide enough for a tablet held sideways. */
export function setArt(id: SetId, look: SetLook): Place {
  switch (id) {
    case 'ROOM': return { back: room(look), front: NOTHING };
    case 'DOORWAY': return { back: doorway(look), front: NOTHING };
    case 'YARD': return { back: yard(look), front: NOTHING };
    case 'CANAL': return { back: canal(look.weather !== 'rain'), front: NOTHING };
    case 'SHOP': return { back: shop(), front: counter() };
    case 'SHELTER': return { back: shelter(), front: NOTHING };
    case 'SHELF': return { back: library(look), front: NOTHING };
    case 'PLAIN': return { back: [fill(block(-2000, -400, 2000, 1500), C.pale)], front: NOTHING };
    case 'PAGE': return { back: page(look), front: NOTHING };
  }
}

const seen = new Map<string, Place>();
/** The same, drawn once. The last few stay at hand, for she keeps coming back to them. */
export function place(id: SetId, look: SetLook): Place {
  const key = [id, look.weather, !!look.night, !!look.dusk, !!look.plain, !!look.bare].join();
  let p = seen.get(key);
  if (!p) {
    p = setArt(id, look);
    if (seen.size > 7) seen.delete(seen.keys().next().value!);
    seen.set(key, p);
  }
  return p;
}

/** Colour to paint behind a set, so a tall phone never shows a gap. */
export function setSky(id: SetId, look: SetLook): string {
  switch (id) {
    case 'ROOM': case 'DOORWAY': return wallOf(look);
    case 'YARD': return AIRS[look.weather].sky[0];
    case 'CANAL': return look.weather === 'rain' ? '#7B8C94' : '#88A0AA';
    case 'SHELTER': return '#9FB0B7';
    case 'SHELF': return look.night ? '#4A2F18' : '#7A4A20';
    case 'PAGE': return C.paper;
    default: return C.pale;
  }
}
