import { HOME, type Pose } from './pose.ts';
import { idle, mixFrames, sample, type Frame } from './player.ts';
import { SCENES, type Cue, type Key, type Light, type SceneId } from './scenes.ts';

/**
 * Who wins when two things happen, from "Who wins" in the animation direction.
 * A higher number interrupts a lower one.
 */
export function rankOf(id: SceneId): number {
  if (id[0] === 'H') return 6;
  if (id[0] === 'O' || ['S4', 'S5', 'S8', 'N5', 'E2', 'E3', 'K1', 'K2'].includes(id)) return 5;
  if ('NDETPX'.includes(id[0]) || id === 'G7' || id === 'S6' || id === 'S7') return 4;
  if (id[0] === 'W' || id === 'S2' || id === 'S3') return 3;
  if (id === 'M0' || id === 'S1') return 1;
  return 2;
}

export type PlayOptions = {
  /** Seconds to wait first. Moods wait 0.3 so the reader reads before she feels. */
  delay?: number;
  /** Seconds to stay on the last frame. Left out, she stays until something else happens. A loop plays whole rounds. */
  hold?: number;
  /** What follows. */
  next?: { id: SceneId } & PlayOptions;
  onEnd?: () => void;
  /** The reader asked for it, so it doesn't wait behind a greeting. */
  asked?: boolean;
  /** Its drawings, when they depend on the day, such as how much is in her bowl. */
  path?: Key[];
};
type Playing = Omit<PlayOptions, 'path'> & {
  id: SceneId; start: number; began: number; from: Frame; blend: number; cued: number; ended: boolean;
  /** The drawings to play: the scene's own, or for a touch the same ones moved to where she is. */
  path: Key[];
  /** Touch runs on its own clock, so that more taps can carry it on and roll her over again. */
  finger?: { clock: number; last: number; taps: number; rolls: number; back: boolean };
  /** For a touch: how far the scene underneath had got. */
  under?: number;
};
/** How she takes being touched: glad, as usual, too poorly to roll about, or fast asleep. */
export type Feel = 'content' | 'plain' | 'poorly' | 'asleep';

const IN = 0.2, OUT = 0.3, AT_ONCE = 0.1;
/** Frames 2, 3, 4 and 5 of the tickle. Another tap within AGAIN seconds carries it on. */
const [, LOOK, TWIST, FALL, FLAT] = SCENES.H1.keys.map((k) => k.t), AGAIN = 0.7;
const LOW: Pose['body'][] = ['loaf', 'lie', 'curl', 'back'];
export const homeFrame = (x = 0, props: Frame['props'] = {}): Frame => ({ cat: { ...HOME, x }, pal: null, cam: { x: 0, y: 0, s: 1 }, props });

/** A touch finds her wherever she is, in whatever pose, with her things around her, so its drawings start from there. */
export function touched(id: 'H1' | 'H2', { cat: here, props: around, cam }: Frame, feel: Feel = 'plain'): Key[] {
  const scene = SCENES[id], from = scene.keys[0].cat.x, low = LOW.includes(here.body), side = here.flip < 0 ? -1 : 1;
  const calm: Pose = { ...here, paw: 0, mouth: 0, step: 0, gait: 0 }, flick = { ...calm, earR: calm.earR + 26, w: (calm.w || 1) * 0.96 };
  return scene.path.map((k, i): Key => {
    let cat: Pose = { ...k.cat, x: here.x + (k.cat.x - from) * here.s, y: here.y + k.cat.y * here.s, s: here.s * k.cat.s };
    if (id === 'H1' && i === 0) cat = flick;
    else if (id === 'H1' && i === 1) cat = feel === 'asleep' ? { ...flick, earL: calm.earL + 12 } : { ...flick, behind: 0, turn: 1.1 * side, px: 0.8 * side, py: 0.8, eye: feel === 'poorly' ? 0.75 : 1.4, pupil: feel === 'poorly' ? 1.1 : 1.5, joy: 0 };
    // Lying down already, she stays as she lies and only purrs.
    else if (id === 'H2' && low) cat = { ...calm, behind: 0, w: (calm.w || 1) * (k.cat.w || 1), glow: k.cat.glow, eye: feel === 'asleep' ? 0 : k.cat.eye, joy: k.cat.joy, t3: calm.t3 + (k.cat.t3 - scene.keys[0].cat.t3) };
    const props = Object.fromEntries(Object.entries(k.props).map(([name, p]) => [name, { ...p, x: here.x + (p.x - from + (low && i < 2 ? 22 : 0)) * here.s, y: here.y + p.y * here.s * (low && i < 2 ? 0.4 : 1), s: p.s * here.s }]));
    // Rolling about takes room, so what stood in front of her is behind her while she does.
    const kept = id === 'H1' && i > 1 ? Object.fromEntries(Object.entries(around).map(([name, p]) => [name, p.z < 0 || p.z > 1 ? p : { ...p, z: -1 }])) : around;
    return { ...k, cat, cam, props: { ...kept, ...props } };
  });
}

const moved = (path: Key[], x = 0): Key[] => (x ? path.map((k) => ({ ...k, cat: { ...k.cat, x: k.cat.x + x }, pal: k.pal && { ...k.pal, x: k.pal.x + x }, props: Object.fromEntries(Object.entries(k.props).map(([n, p]) => [n, p.h ? p : { ...p, x: p.x + x }])) })) : path);

export class Director {
  private playing: Playing | null = null;
  private waiting: { id: SceneId; o: PlayOptions; at: number }[] = [];
  private seen: Frame;
  private home: Frame;
  private homeFrom: { frame: Frame; at: number } | null = null;
  private now = 0;
  private nextLife = 9;
  private tapped = -9;
  /** How she was before the first of several touches. Each one starts from here, or she would twist further every time. */
  private calm: Frame;
  /** The last two drawings of her, for what hangs from her neck. */
  private trail: Pose[] = [];
  /** Loops underneath everything else, such as "hungry" in the Cat tab. */
  private base: SceneId | null = null;
  still = false;
  feel: Feel = 'plain';
  /** Scenes drawn for the middle of a room, moved to where she sits on this screen. */
  shift: Partial<Record<SceneId, number>> = {};
  /** `hush` ends a sound whose drawing has stopped before it. */
  onCue: ((kind: 'sound' | 'buzz' | 'hush', name: string) => void) | null = null;
  private life: boolean;

  constructor(home: Frame, life = true) {
    this.home = home;
    this.life = life;
    this.seen = this.calm = home;
  }

  get scene(): SceneId | null { return this.playing?.id ?? null; }
  /** What she does when nothing else happens. */
  get under(): SceneId | null { return this.base; }
  /** The evening that a scene brings with it, once it has come to that. A touch leaves the light as it is. */
  get hour(): Light[1] | undefined {
    const p = this.playing, touch = p?.id[0] === 'H', id = touch ? this.base : p?.id, light = id && SCENES[id].light;
    return p && light && (this.still || (touch ? p.under ?? 0 : this.now - p.start) >= light[0]) ? light[1] : undefined;
  }

  setBase(id: SceneId | null) {
    const was = this.base;
    if (was === id) return;
    this.base = id;
    if (!this.playing || this.playing.id === was || rankOf(this.playing.id) <= 3) this.begin(id, {});
  }

  /** Hunger and weather come before moods, even while she only waits. */
  private blocked(rank: number) { return !!this.base && rankOf(this.base) === 3 && rank < 3; }

  /** Returns false when something more important is on stage. */
  play(id: SceneId, o: PlayOptions = {}): boolean {
    const rank = rankOf(id);
    if (o.delay) {
      this.waiting = this.waiting.filter((w) => rankOf(w.id) !== rank);
      this.waiting.push({ id, o: { ...o, delay: 0 }, at: this.now + o.delay });
      return true;
    }
    if (!o.asked && this.blocked(rank)) return false;
    const p = this.playing;
    if (p && !p.ended && p.id !== this.base && !o.asked) {
      const busy = rankOf(p.id);
      if (busy > rank || (busy === rank && rank === 4)) {
        // App events wait their turn; moods that arrive late are simply missed.
        if (rank >= 4 && this.waiting.length < 3) this.waiting.push({ id, o, at: this.now });
        return false;
      }
    }
    this.begin(id, o);
    return true;
  }

  /** A tap on her. One plays the first two drawings of the tickle, then she carries on. More taps tip her over, and every extra one rolls her again, faster. */
  tap() {
    const f = this.playing?.id === 'H1' ? this.playing.finger : undefined, again = this.now - this.tapped < AGAIN, rolls = this.feel === 'plain' || this.feel === 'content';
    this.tapped = this.now;
    if (f && rolls) { f.taps++; if (f.taps > 2) f.rolls = Math.min(4, f.rolls + 1); return; }
    this.begin('H1', rolls && this.feel === 'content' ? { next: { id: 'H2', hold: 0 } } : {}, again);
    const clock = again && rolls ? LOOK : 0, p = this.playing!;
    p.finger = { clock, last: this.now, taps: again && rolls ? 2 : 1, rolls: 0, back: false };
    p.cued = clock || -1;
  }
  /** A finger that stays on her. She purrs until it lifts. */
  hold() { this.begin('H2', {}); }
  lift() { if (this.playing?.id === 'H2') this.finish(); }

  /** Lets go of the current scene and goes home. */
  rest() { if (this.playing && this.playing.id !== this.base) this.finish(); }
  clearWaiting() { this.waiting = []; }

  private begin(id: SceneId | null, o: PlayOptions, again = false) {
    if (this.playing && !this.playing.ended) this.hush(this.playing);
    if (!id) { this.goHome(); return; }
    const touch = id === 'H1' || id === 'H2', was = this.playing, mine = was?.id === this.base || was?.id[0] === 'H';
    if (touch && !again && was?.id[0] !== 'H') this.calm = this.seen;
    // What lies around her stays there while she is touched. A mood's own things go with the mood.
    const { finger: _, ...around } = mine ? this.calm.props : {};
    const path = touch ? touched(id, { ...this.calm, props: around }, this.feel) : o.path ?? moved(SCENES[id].path, this.shift[id]), under = !touch ? undefined : was?.id === this.base ? this.now - was!.start : was?.under;
    const far = Math.abs(path[0].cat.x - this.seen.cat.x) > 60 && this.seen.cat.o > 0.5;
    this.homeFrom = null;
    this.playing = { ...o, id, path, under, start: this.now, began: this.now, from: this.seen, blend: id[0] === 'H' ? AT_ONCE : far ? 0.42 : IN, cued: -1, ended: false };
  }

  private goHome() {
    this.homeFrom = { frame: this.seen, at: this.now };
    this.playing = null;
    this.nextLife = this.now + 7 + Math.random() * 12;
  }

  /** Sound plays only with its drawing. */
  private hush(p: Playing) { for (const [at, name] of SCENES[p.id].sound) if (at <= p.cued) this.onCue?.('hush', name); }

  private finish() {
    const p = this.playing;
    if (!p) return;
    if (SCENES[p.id].then === 'loop') this.hush(p);
    p.ended = true;
    const ready = this.waiting.findIndex((w) => w.at <= this.now);
    if (p.next && !(p.finger && p.finger.taps < 2)) { const { id, ...o } = p.next; this.begin(id, o); }
    else if (ready >= 0) { const [w] = this.waiting.splice(ready, 1); this.begin(w.id, w.o); }
    else if (this.base) {
      this.begin(this.base, {});
      // She only looked up, so she carries on where she was.
      if (p.under !== undefined && (p.finger ? p.finger.taps < 2 : LOW.includes(this.seen.cat.body))) { this.playing!.start = this.now - p.under; this.playing!.cued = p.under; }
    } else this.goHome();
    p.onEnd?.();
  }

  private cue(p: Playing, t: number) {
    const s = SCENES[p.id], round = (x: number) => (s.again ? Math.floor(x / s.length) : 0);
    // Only her purr goes round with its drawing. Everything else is said once.
    if (s.again && round(t) > round(Math.max(0, p.cued))) p.cued = round(t) * s.length - 0.001;
    const fire = (kind: 'sound' | 'buzz', list: Cue[]) => { for (const [at, name] of list) { const when = at + round(t) * s.length; if (when > p.cued && when <= t) this.onCue?.(kind, name); } };
    fire('sound', p.finger && this.feel === 'asleep' ? [] : s.sound); fire('buzz', s.buzz);
    p.cued = Math.max(p.cued, t);
  }

  /** The time inside the tickle. It stops for a look after one tap, and goes back and forth between frames 4 and 5 for extra ones. */
  private finger(f: NonNullable<Playing['finger']>, now: number): number {
    const dt = now - f.last;
    f.last = now;
    if (f.back) { f.clock -= dt * 2; if (f.clock <= FALL) { f.clock = FALL; f.back = false; } } else f.clock += dt * (f.rolls > 0 && f.clock >= FALL ? 2 : 1);
    if (!f.back && f.rolls > 0 && f.clock >= FLAT) { f.rolls--; f.clock = FLAT; f.back = true; }
    return f.clock;
  }

  /** The picture for this moment. Call it about 12 times a second. */
  frame(now: number): Frame {
    const f = this.picture(now);
    if (this.still) return f;
    // Her tag, ribbon and scarf follow her two drawings late.
    const { cat } = f, was = this.trail.length > 1 && this.trail[0].body === cat.body ? this.trail[0] : cat;
    this.trail = [...this.trail.slice(-1), cat];
    const swing = Math.max(-32, Math.min(32, (was.lean - cat.lean) * 1.2 + (was.x - cat.x) * 0.5 * (cat.flip < 0 ? -1 : 1)));
    return Math.abs(swing) < 0.2 ? f : { ...f, cat: { ...cat, tag: cat.tag + swing } };
  }

  private picture(now: number): Frame {
    this.now = now;
    const due = this.waiting.find((w) => w.at <= now && (!this.playing || this.playing.ended || rankOf(w.id) >= (this.playing.id === this.base ? 0 : rankOf(this.playing.id))));
    if (due && !due.o.asked && this.blocked(rankOf(due.id))) this.waiting = this.waiting.filter((w) => w !== due);
    else if (due && !(this.playing && !this.playing.ended && rankOf(due.id) === 4 && rankOf(this.playing.id) === 4 && this.playing.id !== this.base)) {
      this.waiting = this.waiting.filter((w) => w !== due);
      this.begin(due.id, due.o);
    }

    const p = this.playing;
    if (!p) {
      if (this.life && !this.still && now > this.nextLife) { this.begin('M0', {}); return this.picture(now); }
      const u = this.homeFrom ? Math.min(1, (now - this.homeFrom.at) / OUT) : 1;
      const f = this.homeFrom && u < 1 ? mixFrames(this.homeFrom.frame, this.home, u) : this.home;
      return (this.seen = this.still ? f : { ...f, cat: idle(f.cat, now, u) });
    }

    const scene = SCENES[p.id], t = p.finger ? this.finger(p.finger, now) : now - p.start, one = p.finger?.taps === 1;
    this.cue(p, t);
    // Whole rounds of a loop, and for one tap only her look.
    const end = one ? TWIST : scene.then === 'home' ? scene.length : p.hold === undefined ? Infinity : scene.then === 'loop' ? Math.ceil((scene.length + p.hold) / scene.length - 1e-6) * scene.length : scene.length + p.hold;
    if (this.still) {
      // Reduced motion: frame 5, held.
      if (now - p.began > Math.max(1.6, end) && p.id !== this.base) { this.finish(); return this.picture(now); }
      return (this.seen = p.path[Math.min(4, scene.keys.length - 1)]);
    }
    if (t >= end && (scene.then === 'home' || one || t > scene.length)) {
      const before = this.seen;
      this.finish();
      this.seen = before;
      return this.picture(now);
    }
    const { frame, done } = sample(scene, one ? Math.min(t, LOOK) : t, p.path);
    if (done && !p.ended && scene.then !== 'home' && p.hold === undefined) { p.ended = true; p.onEnd?.(); }

    const into = now - p.began;
    let out = frame;
    if (into < p.blend) {
      const u = into / p.blend;
      out = mixFrames(p.from, frame, u * u * (3 - 2 * u));
      // A long way to go is a hop, not a slide.
      if (p.blend > IN) out = { ...out, cat: { ...out.cat, y: out.cat.y + Math.sin(u * Math.PI) * 26 } };
    }
    return (this.seen = { ...out, cat: idle(out.cat, now, 0), pal: out.pal ? idle(out.pal, now + 1.7, 0, 40) : null });
  }
}
