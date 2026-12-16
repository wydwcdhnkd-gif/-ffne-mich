/**
 * Gemeinsamer Audio-Kontext für Musik und Soundeffekte.
 *
 * Mobile Browser (vor allem iPhone/Safari) geben Audio nur frei, wenn der
 * Kontext innerhalb eines echten Klicks/Tipps gestartet wird. Außerdem
 * schaltet der Lautlos-Schalter am iPhone Web-Audio stumm – dagegen hilft
 * die Audio-Session „playback“ bzw. eine stumme <audio>-Spur.
 */
let ctx: AudioContext | null = null;
let silentEl: HTMLAudioElement | null = null;
const listeners = new Set<() => void>();

export function getCtx(): AudioContext | null {
  return ctx;
}

/** Wird aufgerufen, sobald Audio freigeschaltet ist (z. B. um Musik zu starten). */
export function onUnlock(fn: () => void) {
  listeners.add(fn);
}

/** Stumme WAV-Datei als Blob-URL (0,5 s, 8 kHz, 8 Bit). */
function silentWavUrl(): string {
  const n = 4000;
  const buf = new ArrayBuffer(44 + n);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + n, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true);
  v.setUint16(34, 8, true);
  str(36, 'data');
  v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

/** Muss aus einem Klick/Tipp heraus laufen. Mehrfach aufrufen ist harmlos. */
export function unlockAudio() {
  try {
    // Safari 16.4+: Wiedergabe trotz Lautlos-Schalter
    const nav = navigator as Navigator & { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    /* nicht unterstützt */
  }
  try {
    if (!silentEl) {
      silentEl = new Audio(silentWavUrl());
      silentEl.loop = true;
      silentEl.setAttribute('playsinline', '');
      silentEl.volume = 0.01;
    }
    void silentEl.play().catch(() => undefined);
  } catch {
    /* egal */
  }
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      document.addEventListener('visibilitychange', () => {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else void ctx.resume();
      });
    }
    if (ctx.state !== 'running') void ctx.resume();
    // Klassischer iOS-Trick: einen leeren Puffer abspielen
    const b = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    ctx = null;
    return;
  }
  listeners.forEach((fn) => fn());
}

/** Bei jedem echten Klick/Loslassen freischalten (pointerdown zählt mobil nicht). */
export function installAudioUnlock() {
  const h = () => unlockAudio();
  document.addEventListener('click', h, true);
  document.addEventListener('touchend', h, true);
  document.addEventListener('keydown', h, true);
}
