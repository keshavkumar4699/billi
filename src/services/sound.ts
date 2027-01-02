import { requireOptionalNativeModule } from 'expo';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Image, Platform } from 'react-native';
import { useBilli } from '../state/store';

/** Her voice needs natural recordings, so those cues stay silent until files are added. See assets/sounds/README.md. */
const FILES: Record<string, number> = {
  rain: require('../../assets/sounds/rain.mp3'), purr: require('../../assets/sounds/purr.mp3'), insects: require('../../assets/sounds/insects.mp3'),
  hum: require('../../assets/sounds/hum.mp3'), chime: require('../../assets/sounds/chime.mp3'), note: require('../../assets/sounds/note.mp3'), tinkle: require('../../assets/sounds/tinkle.mp3'),
  clink: require('../../assets/sounds/clink.mp3'), bell: require('../../assets/sounds/bell.mp3'), page: require('../../assets/sounds/page.mp3'), rustle: require('../../assets/sounds/rustle.mp3'),
  cloth: require('../../assets/sounds/cloth.mp3'), wind: require('../../assets/sounds/wind.mp3'), steps: require('../../assets/sounds/steps.mp3'), snow: require('../../assets/sounds/snow.mp3'),
  splash: require('../../assets/sounds/splash.mp3'), crunch: require('../../assets/sounds/crunch.mp3'),
};
const SAME: Record<string, [string, number]> = { rainSoft: ['rain', 0.5], rustleSoft: ['rustle', 0.35], purrSoft: ['purr', 0.6] };

type Voice = { start: (volume: number, loop: boolean) => void; volume: (v: number) => void; stop: () => void };
const voices = new Map<string, Voice>();
let ready = false, background: { name: string; voice: Voice } | null = null;

/**
 * In a finished Android app, sounds go through modules/billi-sound. A music player there would take over the reader's
 * headphone buttons. Expo Go and a development build don't have that module or those files, so they use the player too.
 */
const pool = Platform.OS === 'android' ? requireOptionalNativeModule<{ play: (file: string, volume: number, loop: boolean) => void; volume: (file: string, v: number) => void; stop: (file: string) => void }>('BilliSound') : null;

function voice(name: string): Voice | null {
  if (!FILES[name]) return null;
  let v = voices.get(name);
  if (!v) { v = (pool && pooled(name)) || played(name); voices.set(name, v); }
  return v;
}
function pooled(name: string): Voice | null {
  const file = Image.resolveAssetSource(FILES[name])?.uri;
  return pool && file && /^\w+$/.test(file) ? { start: (volume, loop) => pool.play(file, volume, loop), volume: (x) => pool.volume(file, x), stop: () => pool.stop(file) } : null;
}
function played(name: string): Voice {
  if (!ready) {
    ready = true;
    // The phone's silent switch wins, and she never stops someone's music.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  }
  const p: AudioPlayer = createAudioPlayer(FILES[name]);
  return {
    start: (volume, loop) => { p.volume = volume; p.loop = loop; void Promise.resolve(p.seekTo(0)).then(() => p.play()).catch(() => {}); },
    volume: (x) => { p.volume = x; }, stop: () => p.pause(),
  };
}
const level = () => { const s = useBilli.getState(); return s.prefs.sound ? (s.reader.child ? 0.5 : 0.8) : 0; };

export function play(cue: string) {
  const [name, soft] = SAME[cue] ?? [cue, 1], volume = level() * soft;
  if (!volume || background?.name === name) return;
  clearTimeout(fading.get(name));
  try { voice(name)?.start(volume, false); } catch { /* a browser may refuse sound before the first tap */ }
}

const fading = new Map<string, ReturnType<typeof setTimeout>>();
/** She stopped what made the sound, so it fades with her. */
export function hush(cue: string) {
  const [name, soft] = SAME[cue] ?? [cue, 1], v = voices.get(name);
  if (!v || background?.name === name) return;
  clearTimeout(fading.get(name));
  let loud = level() * soft;
  const step = () => { loud -= 0.2; try { if (loud > 0) { v.volume(loud); fading.set(name, setTimeout(step, 60)); } else v.stop(); } catch { /* as above */ } };
  step();
}

/** One quiet sound that lasts as long as a place does, such as rain by the canal. */
export function ambient(name: string | null, soft = 1) {
  const volume = name ? level() * soft : 0;
  try {
    if (background && (background.name !== name || !volume)) { background.voice.stop(); background = null; }
    if (!name || !volume) return;
    if (background) { background.voice.volume(volume); return; }
    const v = voice(name);
    if (v) { background = { name, voice: v }; v.start(volume, true); }
  } catch { /* as above */ }
}
