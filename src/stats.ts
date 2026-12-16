/**
 * Spielstatistik des menschlichen Spielers – lokal im Browser gespeichert.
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

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(stats));
  } catch {
    /* egal */
  }
  subs.forEach((f) => f());
}

export const getStats = () => stats;
export function subscribeStats(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}

export function resetStats() {
  stats = empty();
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
