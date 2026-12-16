/**
 * Kleine Soundeffekte, live mit WebAudio erzeugt (keine Audiodateien nötig).
 * Startet erst nach dem ersten Tipp (Browser-Regel) und lässt sich stummschalten.
 */
type Sfx = 'card' | 'pass' | 'win' | 'special' | 'turn' | 'deal' | 'tap' | 'yes' | 'no' | 'fanfare';

const KEY = 'arschloch.muted';
let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem(KEY, m ? '1' : '0');
  } catch {
    /* egal */
  }
}

/** Muss aus einem Klick heraus aufgerufen werden. */
export function unlockAudio() {
  try {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, slideTo?: number) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(start: number, dur: number, vol = 0.12) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 1800;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.buffer = buf;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export function sfx(name: Sfx) {
  if (muted || !ctx || ctx.state !== 'running') return;
  switch (name) {
    case 'card':
      noise(0, 0.08, 0.22);
      tone(420, 0, 0.06, 'triangle', 0.08);
      break;
    case 'deal':
      for (let i = 0; i < 8; i++) noise(i * 0.06, 0.05, 0.12);
      break;
    case 'pass':
      tone(330, 0, 0.12, 'sine', 0.12, 220);
      break;
    case 'tap':
      tone(880, 0, 0.05, 'triangle', 0.08);
      break;
    case 'turn':
      tone(660, 0, 0.09, 'sine', 0.12);
      tone(990, 0.09, 0.14, 'sine', 0.12);
      break;
    case 'win':
      [523, 659, 784].forEach((f, i) => tone(f, i * 0.08, 0.18, 'triangle', 0.13));
      break;
    case 'yes':
      tone(523, 0, 0.1, 'triangle', 0.13);
      tone(784, 0.1, 0.2, 'triangle', 0.13);
      break;
    case 'no':
      tone(300, 0, 0.12, 'square', 0.06);
      tone(220, 0.12, 0.2, 'square', 0.06);
      break;
    case 'special':
      [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.22, 'triangle', 0.12));
      break;
    case 'fanfare':
      [523, 523, 523, 698, 880].forEach((f, i) => tone(f, [0, 0.12, 0.24, 0.4, 0.62][i], i === 4 ? 0.6 : 0.14, 'triangle', 0.14));
      break;
  }
}

export function vibrate(ms: number) {
  try {
    const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    if (ua && !ua.hasBeenActive) return;
    navigator.vibrate?.(ms);
  } catch {
    /* nicht unterstützt */
  }
}
