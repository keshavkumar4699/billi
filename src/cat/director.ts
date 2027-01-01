import { HOME } from './pose.ts';
import { idle, mixFrames, sample, stillFrame, type Frame } from './player.ts';
import { SCENES, type Cue, type SceneId } from './scenes.ts';

/**
 * Who wins when two things happen, from "Who wins" in the animation direction.
 * A higher number interrupts a lower one.
 */
export function rankOf(id: SceneId): number {
  if (id[0] === 'H') return 6;
  if (id[0] === 'O' || ['S4', 'S5', 'S8', 'N5', 'E2', 'E3', 'K1', 'K2'].includes(id)) return 5;
  if ('NDETP'.includes(id[0]) || id === 'G7' || id === 'S6' || id === 'S7') return 4;
  if (id[0] === 'W' || id === 'S2' || id === 'S3') return 3;
  if (id === 'M0' || id === 'S1') return 1;
  return 2;
}

export type PlayOptions = {
  /** Seconds to wait first. Moods wait 0.3 so the reader reads before she feels. */
  delay?: number;
  /** Seconds to stay on the last frame. Left out, she stays until something else happens. */
  hold?: number;
  /** What follows. */
  next?: SceneId;
  onEnd?: () => void;
  /** The reader asked for it, so it doesn't wait behind a greeting. */
  asked?: boolean;
};
type Playing = PlayOptions & { id: SceneId; start: number; from: Frame; blend: number; cued: number; ended: boolean };

const IN = 0.2, OUT = 0.3;
export const homeFrame = (x = 0, props: Frame['props'] = {}): Frame => ({ cat: { ...HOME, x }, pal: null, cam: { x: 0, y: 0, s: 1 }, props });

export class Director {
  private playing: Playing | null = null;
  private waiting: { id: SceneId; o: PlayOptions; at: number }[] = [];
  private seen: Frame;
  private home: Frame;
  private homeFrom: { frame: Frame; at: number } | null = null;
  private now = 0;
  private nextLife = 9;
  /** Loops underneath everything else, such as "hungry" in the Cat tab. */
  private base: SceneId | null = null;
  still = false;
  onCue: ((kind: 'sound' | 'buzz', name: string) => void) | null = null;

  constructor(home: Frame, private life = true) {
    this.home = home;
    this.seen = home;
  }

  get scene(): SceneId | null { return this.playing?.id ?? null; }

  setBase(id: SceneId | null) {
    if (this.base === id) return;
    this.base = id;
    if (!this.playing || rankOf(this.playing.id) <= 3) this.begin(id, {});
  }

  /** Returns false when something more important is on stage. */
  play(id: SceneId, o: PlayOptions = {}): boolean {
    const rank = rankOf(id);
    if (o.delay) {
      this.waiting = this.waiting.filter((w) => rankOf(w.id) !== rank);
      this.waiting.push({ id, o: { ...o, delay: 0 }, at: this.now + o.delay });
      return true;
    }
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

  /** Lets go of the current scene and goes home. */
  rest() { if (this.playing && this.playing.id !== this.base) this.finish(); }
  clearWaiting() { this.waiting = []; }

  private begin(id: SceneId | null, o: PlayOptions) {
    if (!id) { this.goHome(); return; }
    const first = SCENES[id].keys[0];
    const far = Math.abs(first.cat.x - this.seen.cat.x) > 60 && this.seen.cat.o > 0.5;
    this.homeFrom = null;
    this.playing = { ...o, id, start: this.now, from: this.seen, blend: far ? 0.42 : IN, cued: -1, ended: false };
  }

  private goHome() {
    this.homeFrom = { frame: this.seen, at: this.now };
    this.playing = null;
    this.nextLife = this.now + 7 + Math.random() * 12;
  }

  private finish() {
    const p = this.playing;
    if (!p) return;
    p.ended = true;
    const ready = this.waiting.findIndex((w) => w.at <= this.now);
    if (p.next) this.begin(p.next, {});
    else if (ready >= 0) { const [w] = this.waiting.splice(ready, 1); this.begin(w.id, w.o); }
    else if (this.base) this.begin(this.base, {});
    else this.goHome();
    p.onEnd?.();
  }

  private cue(p: Playing, t: number) {
    const s = SCENES[p.id];
    const fire = (kind: 'sound' | 'buzz', list: Cue[]) => { for (const [at, name] of list) if (at > p.cued && at <= t) this.onCue?.(kind, name); };
    fire('sound', s.sound); fire('buzz', s.buzz);
    p.cued = t;
  }

  /** The picture for this moment. Call it about 12 times a second. */
  frame(now: number): Frame {
    this.now = now;
    const due = this.waiting.find((w) => w.at <= now && (!this.playing || this.playing.ended || rankOf(w.id) >= (this.playing.id === this.base ? 0 : rankOf(this.playing.id))));
    if (due && !(this.playing && !this.playing.ended && rankOf(due.id) === 4 && rankOf(this.playing.id) === 4 && this.playing.id !== this.base)) {
      this.waiting = this.waiting.filter((w) => w !== due);
      this.begin(due.id, due.o);
    }

    const p = this.playing;
    if (!p) {
      if (this.life && !this.still && now > this.nextLife) { this.begin('M0', {}); return this.frame(now); }
      const u = this.homeFrom ? Math.min(1, (now - this.homeFrom.at) / OUT) : 1;
      const f = this.homeFrom && u < 1 ? mixFrames(this.homeFrom.frame, this.home, u) : this.home;
      return (this.seen = this.still ? f : { ...f, cat: idle(f.cat, now, u) });
    }

    const t = now - p.start, scene = SCENES[p.id];
    this.cue(p, t);
    if (this.still) {
      // Reduced motion: frame 5, held.
      if (t > Math.max(1.6, scene.length) && p.id !== this.base && (scene.then === 'home' || p.hold !== undefined)) { this.finish(); return this.frame(now); }
      return (this.seen = stillFrame(p.id));
    }
    const { frame, done } = sample(scene, t);
    if (done && (scene.then === 'home' || (p.hold !== undefined && t > scene.length + p.hold))) {
      const before = this.seen;
      this.finish();
      this.seen = before;
      return this.frame(now);
    }
    if (done && !p.ended && scene.then === 'hold' && p.hold === undefined) { p.ended = true; p.onEnd?.(); }

    let out = frame;
    if (t < p.blend) {
      const u = t / p.blend;
      out = mixFrames(p.from, frame, u * u * (3 - 2 * u));
      // A long way to go is a hop, not a slide.
      if (p.blend > IN) out = { ...out, cat: { ...out.cat, y: out.cat.y + Math.sin(u * Math.PI) * 26 } };
    }
    return (this.seen = { ...out, cat: idle(out.cat, now, 0), pal: out.pal ? idle(out.pal, now + 1.7, 0, 40) : null });
  }
}
