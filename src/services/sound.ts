import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useBilli } from '../state/store';

/** Her voice needs natural recordings, so those cues stay silent until files are added. See assets/sounds/README.md. */
const FILES: Record<string, number> = {
  rain: require('../../assets/sounds/rain.mp3'), purr: require('../../assets/sounds/purr.mp3'), insects: require('../../assets/sounds/insects.mp3'),
  hum: require('../../assets/sounds/hum.mp3'), chime: require('../../assets/sounds/chime.mp3'), note: require('../../assets/sounds/note.mp3'), tinkle: require('../../assets/sounds/tinkle.mp3'),
  clink: require('../../assets/sounds/clink.mp3'), bell: require('../../assets/sounds/bell.mp3'), page: require('../../assets/sounds/page.mp3'), rustle: require('../../assets/sounds/rustle.mp3'),
  cloth: require('../../assets/sounds/cloth.mp3'), wind: require('../../assets/sounds/wind.mp3'), steps: require('../../assets/sounds/steps.mp3'), snow: require('../../assets/sounds/snow.mp3'),
  splash: require('../../assets/sounds/splash.mp3'), crunch: require('../../assets/sounds/crunch.mp3'),
};
const SAME: Record<string, [string, number]> = { rainSoft: ['rain', 0.5] };
const players = new Map<string, AudioPlayer>();
let ready = false, background: { name: string; player: AudioPlayer } | null = null;

function player(name: string): AudioPlayer | null {
  if (!FILES[name]) return null;
  if (!ready) {
    ready = true;
    // The phone's silent switch wins, and she never stops someone's music.
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  }
  let p = players.get(name);
  if (!p) { p = createAudioPlayer(FILES[name]); players.set(name, p); }
  return p;
}
const level = () => { const s = useBilli.getState(); return s.prefs.sound ? (s.reader.child ? 0.5 : 0.8) : 0; };

export function play(cue: string) {
  const [name, soft] = SAME[cue] ?? [cue, 1], volume = level() * soft;
  if (!volume) return;
  try {
    const p = player(name);
    if (!p || background?.name === name) return;
    p.volume = volume; p.loop = false;
    void Promise.resolve(p.seekTo(0)).then(() => p.play()).catch(() => {});
  } catch { /* a browser may refuse sound before the first tap */ }
}

/** One quiet sound that lasts as long as a place does, such as rain by the canal. */
export function ambient(name: string | null, soft = 1) {
  const volume = name ? level() * soft : 0;
  try {
    if (background && (background.name !== name || !volume)) { background.player.pause(); background = null; }
    if (!name || !volume) return;
    if (!background) { const p = player(name); if (!p) return; p.loop = true; background = { name, player: p }; p.play(); }
    background.player.volume = volume;
  } catch { /* as above */ }
}
