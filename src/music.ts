/**
 * Hintergrundmusik im Lo-Fi-Hip-Hop-Stil: gezupfte Gitarre (Karplus-Strong) in Moll,
 * dazu ein entspannter Boom-Bap-Beat (Kick, Snare, Hi-Hat mit Swing) und leises
 * Vinyl-Knistern. Alles wird im Browser erzeugt – keine Audiodateien nötig.
 */
import { getCtx, onUnlock, unlockAudio } from './audio';

const KEY = 'arschloch.music';
const BPM = 84;
const SIXTEENTH = 60 / BPM / 4;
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
let guitarBus: GainNode | null = null;
let drumBus: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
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

// Akkorde (MIDI) in a-Moll: Am7 – Fmaj7 – Dm7 – E7, Bass + 4 Saiten
const CHORDS = [
  [45, 52, 55, 60, 64],
  [41, 48, 52, 57, 60],
  [38, 45, 50, 53, 57],
  [40, 47, 50, 56, 59],
];
// Fingerpicking pro Takt (8 Achtel): Index in den Akkord
const PICK = [0, 2, 3, 4, 1, 3, 2, 4];
// Kleine Melodie (a-Moll-Pentatonik) über 8 Takte (64 Achtel); 0 = Pause
const MELODY = [
  76, 0, 0, 74, 0, 72, 0, 0,   69, 0, 0, 0, 0, 0, 72, 0,
  74, 0, 0, 72, 0, 69, 0, 0,   0, 0, 0, 0, 0, 0, 0, 0,
  76, 0, 0, 79, 0, 76, 0, 74,  72, 0, 0, 0, 74, 0, 0, 0,
  72, 0, 0, 69, 0, 0, 67, 0,   68, 0, 0, 0, 0, 0, 0, 0,
];
// Beat pro Takt in Sechzehnteln: x = Kick, s = Snare, h = Hi-Hat
const KICK = [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0];
const SNARE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
const HAT = [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0];

function play(midi: number, time: number, vol: number, toReverb = 0.3) {
  if (!ctx || !guitarBus || !reverbIn) return;
  const src = ctx.createBufferSource();
  src.buffer = pluck(ctx, midi);
  // leichte Humanisierung
  src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.002;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(g);
  g.connect(guitarBus);
  if (toReverb) {
    const r = ctx.createGain();
    r.gain.value = toReverb;
    g.connect(r).connect(reverbIn);
  }
  src.start(time + Math.random() * 0.012);
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuf) return noiseBuf;
  const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseBuf = b;
  return b;
}

function env(c: AudioContext, t: number, peak: number, dur: number): GainNode {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(drumBus!);
  return g;
}

function kick(t: number) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
  o.connect(env(ctx, t, 0.9, 0.42));
  o.start(t);
  o.stop(t + 0.45);
}

function snare(t: number) {
  if (!ctx) return;
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1700;
  bp.Q.value = 0.8;
  n.connect(bp).connect(env(ctx, t, 0.38, 0.2));
  n.start(t, Math.random() * 0.5);
  n.stop(t + 0.22);
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  o.connect(env(ctx, t, 0.18, 0.1));
  o.start(t);
  o.stop(t + 0.12);
}

function hat(t: number, vol: number) {
  if (!ctx) return;
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 7000;
  n.connect(hp).connect(env(ctx, t, vol, 0.045));
  n.start(t, Math.random() * 0.5);
  n.stop(t + 0.06);
}

/** Leises Vinyl-Knistern: vereinzelte kurze Klicks. */
function crackle(t: number) {
  if (!ctx || Math.random() > 0.35) return;
  const n = ctx.createBufferSource();
  n.buffer = noise(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3000;
  n.connect(hp).connect(env(ctx, t + Math.random() * SIXTEENTH, 0.05 + Math.random() * 0.05, 0.008));
  n.start(t, Math.random() * 0.5);
  n.stop(t + SIXTEENTH + 0.02);
}

function schedule() {
  if (!ctx) return;
  while (nextTime < ctx.currentTime + 0.35) {
    const s16 = step % 16;
    const bar = Math.floor(step / 16) % CHORDS.length;
    // Beat (erst ab dem 2. Takt, kleines Intro)
    if (step >= 16) {
      if (KICK[s16]) kick(nextTime);
      if (SNARE[s16]) snare(nextTime);
      if (HAT[s16]) hat(nextTime, s16 % 4 === 0 ? 0.16 : 0.09);
    }
    crackle(nextTime);
    // Gitarre auf jeder Achtel
    if (s16 % 2 === 0) {
      const e = s16 / 2;
      const eighth = Math.floor(step / 2);
      const chord = CHORDS[bar];
      play(chord[PICK[e]], nextTime, e === 0 ? 0.42 : 0.28 + Math.random() * 0.05);
      if (e === 0) play(chord[3], nextTime + 0.02, 0.16);
      // Melodie nur in jedem zweiten Durchgang, damit es nicht nervt
      const m = MELODY[eighth % MELODY.length];
      if (m && Math.floor(eighth / MELODY.length) % 2 === 1) play(m, nextTime, 0.24, 0.45);
    }
    // Swing: Off-Beat-Sechzehntel etwas später
    nextTime += s16 % 2 === 0 ? SIXTEENTH * 1.16 : SIXTEENTH * 0.84;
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
    noiseBuf = null;
    master = c.createGain();
    master.gain.value = 0;
    master.connect(c.destination);
    // Gitarre: Höhen sanft dämpfen, damit sie weich im Hintergrund bleibt
    guitarBus = c.createGain();
    const soft = c.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 2200;
    guitarBus.connect(soft).connect(master);
    // Beat: etwas leiser als die Gitarre
    drumBus = c.createGain();
    drumBus.gain.value = 0.55;
    drumBus.connect(master);
    const rev = makeReverb(c);
    reverbIn = c.createGain();
    reverbIn.connect(rev).connect(guitarBus);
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
