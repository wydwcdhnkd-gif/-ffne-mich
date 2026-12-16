/**
 * Entspannte Hintergrundmusik: gezupfte Akustikgitarre (Karplus-Strong-Synthese),
 * eine ruhige Akkordfolge im Fingerpicking, eine kleine Melodie und etwas Hall.
 * Alles wird im Browser erzeugt – keine Audiodateien nötig.
 */
import { getCtx, onUnlock, unlockAudio } from './audio';

const KEY = 'arschloch.music';
const BPM = 76;
const EIGHTH = 60 / BPM / 2;
/** Maximale Musiklautstärke (Regler auf 100 %). Standard 40 % ≈ leiser Hintergrund. */
const MAX_GAIN = 0.3;
const VOL_KEY = 'arschloch.musicVolume';
let level = (() => {
  try {
    const v = parseFloat(localStorage.getItem(VOL_KEY) ?? '');
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.4;
  } catch {
    return 0.4;
  }
})();

export const getMusicVolume = () => level;

/** Musiklautstärke 0–1 setzen (wirkt sofort und wird gespeichert). */
export function setMusicVolume(v: number) {
  level = Math.min(1, Math.max(0, v));
  try {
    localStorage.setItem(VOL_KEY, String(level));
  } catch {
    /* egal */
  }
  if (ctx && master && timer !== null) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(level * MAX_GAIN, ctx.currentTime, 0.05);
  }
}

let ctx: AudioContext | null = null; // gemeinsamer Kontext aus audio.ts
let master: GainNode | null = null;
let reverbIn: GainNode | null = null;
let timer: number | null = null;
let step = 0;
let nextTime = 0;
const cache = new Map<number, AudioBuffer>();

let enabled = (() => {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
})();

export const isMusicOn = () => enabled;

const midiToHz = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** Eine gezupfte Saite als fertiger Audiopuffer (Karplus-Strong). */
function pluck(c: AudioContext, midi: number): AudioBuffer {
  const hit = cache.get(midi);
  if (hit) return hit;
  const sr = c.sampleRate;
  const dur = midi < 48 ? 3.2 : 2.4;
  const out = c.createBuffer(1, Math.floor(sr * dur), sr);
  const d = out.getChannelData(0);
  const n = Math.max(2, Math.round(sr / midiToHz(midi)));
  const ring = new Float32Array(n);
  // weiches Anschlagen: gefiltertes Rauschen
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const r = Math.random() * 2 - 1;
    prev = prev * 0.55 + r * 0.45;
    ring[i] = prev;
  }
  const decay = midi < 48 ? 0.9975 : 0.996;
  let idx = 0;
  for (let i = 0; i < d.length; i++) {
    const cur = ring[idx];
    const nxt = ring[(idx + 1) % n];
    d[i] = cur;
    ring[idx] = decay * 0.5 * (cur + nxt);
    idx = (idx + 1) % n;
  }
  // sanftes Einblenden gegen Knackser
  for (let i = 0; i < 64 && i < d.length; i++) d[i] *= i / 64;
  cache.set(midi, out);
  return out;
}

function makeReverb(c: AudioContext): ConvolverNode {
  const sr = c.sampleRate;
  const len = Math.floor(sr * 2.2);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  const conv = c.createConvolver();
  conv.buffer = ir;
  return conv;
}

// Akkorde (MIDI): Fmaj7 – Em7 – Dm7 – Cmaj7, Bass + 4 Saiten
const CHORDS = [
  [41, 48, 52, 57, 60],
  [40, 47, 50, 55, 59],
  [38, 45, 50, 53, 57],
  [36, 43, 52, 55, 59],
];
// Fingerpicking pro Takt (8 Achtel): Index in den Akkord
const PICK = [0, 2, 3, 4, 1, 3, 2, 4];
// Kleine Melodie über 8 Takte (64 Achtel); 0 = Pause
const MELODY = [
  76, 0, 0, 79, 0, 0, 77, 0,   76, 0, 0, 0, 74, 0, 0, 0,
  72, 0, 0, 74, 0, 76, 0, 0,   0, 0, 0, 0, 0, 0, 0, 0,
  76, 0, 0, 79, 0, 0, 81, 0,   79, 0, 0, 0, 76, 0, 74, 0,
  72, 0, 0, 0, 74, 0, 72, 0,   71, 0, 0, 0, 0, 0, 0, 0,
];

function play(midi: number, time: number, vol: number, toReverb = 0.3) {
  if (!ctx || !master || !reverbIn) return;
  const src = ctx.createBufferSource();
  src.buffer = pluck(ctx, midi);
  // leichte Humanisierung
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.002;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(g);
  g.connect(master);
  if (toReverb) {
    const r = ctx.createGain();
    r.gain.value = toReverb;
    g.connect(r).connect(reverbIn);
  }
  src.start(time + Math.random() * 0.012);
}

function schedule() {
  if (!ctx) return;
  while (nextTime < ctx.currentTime + 0.35) {
    const bar = Math.floor(step / 8) % CHORDS.length;
    const e = step % 8;
    const chord = CHORDS[bar];
    const note = chord[PICK[e]];
    play(note, nextTime, e === 0 ? 0.42 : 0.3 + Math.random() * 0.05);
    // Auf der Eins leise einen zweiten Ton dazu (voller Klang)
    if (e === 0) play(chord[3], nextTime + 0.02, 0.18);
    // Melodie nur in jedem zweiten Durchgang, damit es nicht nervt
    const m = MELODY[step % MELODY.length];
    if (m && Math.floor(step / MELODY.length) % 2 === 1) play(m, nextTime, 0.24, 0.45);
    nextTime += e % 2 === 0 ? EIGHTH * 1.08 : EIGHTH * 0.92; // leichter Swing
    step++;
  }
}

function start() {
  const c = getCtx();
  if (!c) return;
  if (ctx !== c) {
    // Ausgabekette einmalig an den gemeinsamen Kontext hängen
    ctx = c;
    cache.clear();
    master = c.createGain();
    master.gain.value = 0;
    // Höhen sanft dämpfen, damit die Gitarre weich im Hintergrund bleibt
    const soft = c.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2200;
    master.connect(soft).connect(c.destination);
    const rev = makeReverb(c);
    reverbIn = c.createGain();
    reverbIn.connect(rev).connect(master);
  }
  if (c.state !== 'running') void c.resume();
  if (timer !== null) return;
  step = 0;
  nextTime = c.currentTime + 0.15;
  master!.gain.cancelScheduledValues(c.currentTime);
  master!.gain.setValueAtTime(master!.gain.value, c.currentTime);
  master!.gain.setTargetAtTime(level * MAX_GAIN, c.currentTime, 1.5); // langsam einblenden
  timer = window.setInterval(schedule, 90);
  schedule();
}

function stop() {
  if (!ctx || !master || timer === null) return;
  window.clearInterval(timer);
  timer = null;
  master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
}

/** Aus einem Klick heraus aufrufen (Browser-Regel für Audio). */
export function ensureMusic() {
  unlockAudio();
  if (enabled) start();
}

// Sobald Audio freigeschaltet ist, Musik starten (falls an)
onUnlock(() => {
  if (enabled) start();
});

export function setMusicOn(on: boolean) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* egal */
  }
  if (on) {
    unlockAudio();
    start();
  } else stop();
}
