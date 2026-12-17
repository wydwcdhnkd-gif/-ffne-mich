/**
 * Spielstatistik des menschlichen Spielers.
 * Gespeichert lokal im Browser UND – wenn die Seite als Claude-Artifact läuft –
 * in deinem privaten Speicher des Artifacts (db, data/users/<id>/stats).
 * So überlebt sie Updates der Seite, gelöschten Browser-Speicher und Gerätewechsel.
 */
import { Card, RANK_NAME, RANK_NAME_PLURAL, RANK_ORDER, Rank } from './game/cards';
import { Role, SpecialKey } from './game/engine';

const KEY = 'arschloch.stats.v1';

export interface Stats {
  rounds: number;
  /** Anzahl je Platz: King, Vize-King, Vize-Arschloch, Arschloch */
  places: [number, number, number, number];
  kingStreak: number;
  bestKingStreak: number;
  arschStreak: number;
  worstArschStreak: number;
  fromArschToKing: number;
  /** Züge nach Art: "2-Q" = Paar Damen */
  plays: Record<string, number>;
  combos: [number, number, number, number];
  /** Gelegte Karten je Rang */
  ranks: Partial<Record<Rank, number>>;
  cardsPlayed: number;
  movesPlayed: number;
  passes: number;
  tricksWon: number;
  aceTricks: number;
  /** Runden, die du mit einem Ass-Zug beendet hast */
  finishedWithAce: number;
  asks: number;
  askHits: number;
  specials: Partial<Record<SpecialKey, number>>;
  /** Wie oft du vor dem jeweiligen Gegner gelandet bist */
  versus: Record<string, { ahead: number; total: number }>;
  /** King-Titel pro Spieler (inkl. dir) */
  crowns: Record<string, number>;
  /** Letzte Platzierungen (1–4), neueste zuletzt */
  history: number[];
  since: string;
}

function empty(): Stats {
  return {
    rounds: 0,
    places: [0, 0, 0, 0],
    kingStreak: 0,
    bestKingStreak: 0,
    arschStreak: 0,
    worstArschStreak: 0,
    fromArschToKing: 0,
    plays: {},
    combos: [0, 0, 0, 0],
    ranks: {},
    cardsPlayed: 0,
    movesPlayed: 0,
    passes: 0,
    tricksWon: 0,
    aceTricks: 0,
    finishedWithAce: 0,
    asks: 0,
    askHits: 0,
    specials: {},
    versus: {},
    crowns: {},
    history: [],
    since: new Date().toLocaleDateString('de-DE'),
  };
}

let stats: Stats = load();
const subs = new Set<() => void>();

function load(): Stats {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch {
    /* kaputt oder nicht verfügbar */
  }
  return empty();
}

/** Grobe „Menge“ an Daten – bei Konflikten gewinnt der Stand mit mehr Spiel. */
const size = (x: Stats) => x.rounds * 1000 + x.movesPlayed + x.passes;

function saveLocal() {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* egal */
  }
}

function save() {
  saveLocal();
  subs.forEach((f) => f());
  scheduleCloud();
}

// --- Cloud (Claude-Artifact-Speicher) ---------------------------------------
type DocRef = { get(): Promise<{ exists: boolean; data(): unknown; metadata?: { fromCache?: boolean } }>; set(v: unknown): Promise<void> };
let cloudDoc: DocRef | null = null;
/** true, sobald der gespeicherte Cloud-Stand einmal gelesen wurde – vorher wird nie überschrieben. */
let cloudReady = false;
let resetPending = false;
let writing = false;
let dirty = false;
let timer: number | undefined;

function scheduleCloud() {
  if (!cloudDoc || !cloudReady) return;
  dirty = true;
  window.clearTimeout(timer);
  timer = window.setTimeout(flushCloud, 1200);
}

async function flushCloud() {
  if (!cloudDoc || writing || !dirty) return;
  writing = true;
  dirty = false;
  try {
    await cloudDoc.set(JSON.parse(JSON.stringify(stats)));
  } catch {
    dirty = true; // beim nächsten Mal nochmal
  } finally {
    writing = false;
    if (dirty) scheduleCloud();
  }
}

async function connectCloud() {
  const claude = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
  if (!claude?.use) return;
  try {
    const [db, user] = (await Promise.all([claude.use('db'), claude.use('user')])) as [
      { doc(path: string): DocRef } | null,
      { id(): Promise<string | null> } | null,
    ];
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const ref = db.doc(`data/users/${id}/stats`);
    // Erst lesen; nur eine echte Server-Antwort zählt.
    for (let attempt = 0; attempt < 5; attempt++) {
      const snap = await ref.get();
      if (snap.metadata?.fromCache && !snap.exists) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      cloudDoc = ref;
      cloudReady = true;
      if (snap.exists && !resetPending) {
        const remote = { ...empty(), ...(snap.data() as Partial<Stats>) } as Stats;
        if (size(remote) >= size(stats)) {
          stats = remote;
          saveLocal();
          subs.forEach((f) => f());
          return;
        }
      }
      // Lokal ist mehr da (oder Cloud leer / zurückgesetzt) → hochladen
      if (size(stats) > 0 || resetPending || snap.exists) {
        dirty = true;
        flushCloud();
      }
      return;
    }
  } catch {
    /* ohne Cloud geht's auch */
  }
}
if (typeof window !== 'undefined') window.setTimeout(connectCloud, 0);

export const getStats = () => stats;
export function subscribeStats(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function resetStats() {
  stats = empty();
  if (!cloudReady) resetPending = true;
  save();
}

// ---------------------------------------------------------------------------
// Erfassen

export function recordPlay(cards: Card[], handEmptyAfter: boolean) {
  const k = `${cards.length}-${cards[0].rank}`;
  stats.plays[k] = (stats.plays[k] ?? 0) + 1;
  stats.combos[cards.length - 1] += 1;
  stats.ranks[cards[0].rank] = (stats.ranks[cards[0].rank] ?? 0) + cards.length;
  stats.cardsPlayed += cards.length;
  stats.movesPlayed += 1;
  if (handEmptyAfter && cards[0].rank === 'A') stats.finishedWithAce += 1;
  save();
}

export function recordPass() {
  stats.passes += 1;
  save();
}

export function recordTrickWon(byAce: boolean) {
  stats.tricksWon += 1;
  if (byAce) stats.aceTricks += 1;
  save();
}

export function recordAsk(hit: boolean) {
  stats.asks += 1;
  if (hit) stats.askHits += 1;
  save();
}

export function recordSpecial(key: SpecialKey) {
  stats.specials[key] = (stats.specials[key] ?? 0) + 1;
  save();
}

/** Rundenende: finishOrder = Spieler-IDs nach Platz, names = Namen je ID, me = deine ID. */
export function recordRoundEnd(finishOrder: number[], names: string[], me: number, myPrevRole: Role | null) {
  const place = finishOrder.indexOf(me); // 0..3
  stats.rounds += 1;
  stats.places[place] += 1;
  stats.history = [...stats.history, place + 1].slice(-30);
  if (place === 0) {
    stats.kingStreak += 1;
    stats.bestKingStreak = Math.max(stats.bestKingStreak, stats.kingStreak);
    if (myPrevRole === 'Arschloch') stats.fromArschToKing += 1;
  } else stats.kingStreak = 0;
  if (place === 3) {
    stats.arschStreak += 1;
    stats.worstArschStreak = Math.max(stats.worstArschStreak, stats.arschStreak);
  } else stats.arschStreak = 0;
  const kingName = names[finishOrder[0]];
  stats.crowns[kingName] = (stats.crowns[kingName] ?? 0) + 1;
  finishOrder.forEach((id, p) => {
    if (id === me) return;
    const v = stats.versus[names[id]] ?? { ahead: 0, total: 0 };
    v.total += 1;
    if (place < p) v.ahead += 1;
    stats.versus[names[id]] = v;
  });
  save();
}

// ---------------------------------------------------------------------------
// Auswertung

export function favoritePlays(s: Stats, n = 3): { label: string; count: number }[] {
  return Object.entries(s.plays)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k, count]) => {
      const [len, rank] = k.split('-') as [string, Rank];
      const n = Number(len);
      const label = n === 1 ? `${RANK_NAME[rank]} einzeln` : `${['', '', 'Zwei', 'Drei', 'Vier'][n]} ${RANK_NAME_PLURAL[rank]}`;
      return { label, count };
    });
}

export function favoriteRank(s: Stats): { rank: Rank; count: number } | null {
  let best: { rank: Rank; count: number } | null = null;
  for (const r of RANK_ORDER) {
    const c = s.ranks[r] ?? 0;
    if (c > 0 && (!best || c > best.count)) best = { rank: r, count: c };
  }
  return best;
}

export function averagePlace(s: Stats): number | null {
  if (!s.rounds) return null;
  return s.places.reduce((sum, c, i) => sum + c * (i + 1), 0) / s.rounds;
}

/** Ist die Statistik mit deinem Claude-Konto verbunden? */
export const isCloudSynced = () => cloudReady;
