import { Card, createDeck, describePlay, shuffle, sortHand } from './cards';
import { Play, canBeat, isAcePlay } from './rules';

export type Role = 'King' | 'Vize-King' | 'Vize-Arschloch' | 'Arschloch';
export const ROLE_BY_PLACE: Role[] = ['King', 'Vize-King', 'Vize-Arschloch', 'Arschloch'];

export type SpecialKey = 'aces3' | 'aces4' | 'tens4';
export const SPECIAL_TEXT: Record<SpecialKey, string> = {
  aces3: '3 Asse',
  aces4: '4 Asse',
  tens4: '4 Zehner',
};

export interface Player {
  id: number;
  name: string;
  isHuman: boolean;
  hand: Card[];
  finished: boolean;
  /** Rolle aus der letzten abgeschlossenen Runde. */
  role: Role | null;
  /** Rolle aus der vorletzten Runde (für die Sonderregel „Ex-Arschloch wird King“). */
  prevRole: Role | null;
  specials: SpecialKey[];
}

export type GameEvent =
  | { id: number; kind: 'bubble'; player: number; text: string; tone?: 'pass' | 'win' | 'play' | 'done' }
  | { id: number; kind: 'banner'; title: string; text?: string; tone: 'special' | 'info' | 'round' };

export interface ExchangeStep {
  taker: number;
  giver: number;
  count: number;
  /** Max. 1 Ass darf genommen werden (King-Regel). */
  aceLimit: boolean;
  label: string;
}

export interface ExchangeRecord extends ExchangeStep {
  taken: Card[];
  given: Card[];
}

export type Phase = 'exchange' | 'playing' | 'roundOver';

export interface GameState {
  round: number;
  phase: Phase;
  players: Player[];
  /** Wer am Zug ist; -1 während ein beendeter Stich abgeräumt wird. */
  current: number;
  pile: Play[];
  passed: boolean[];
  lastPlayer: number | null;
  /** Gesetzt, wenn ein Stich beendet ist und gleich abgeräumt wird. */
  pendingLeader: number | null;
  finishOrder: number[];
  exchangeSteps: ExchangeStep[];
  exchangeIndex: number;
  exchangeResults: ExchangeRecord[];
  events: GameEvent[];
  eventSeq: number;
}

export interface PlayerSetup {
  name: string;
  isHuman: boolean;
}

export const NUM_PLAYERS = 4;
export const topOfPile = (s: GameState): Play | null => (s.pile.length ? s.pile[s.pile.length - 1] : null);

// ---------------------------------------------------------------------------
// Hilfsfunktionen

function clone(s: GameState): GameState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p, hand: [...p.hand], specials: [...p.specials] })),
    pile: [...s.pile],
    passed: [...s.passed],
    finishOrder: [...s.finishOrder],
    exchangeSteps: [...s.exchangeSteps],
    exchangeResults: [...s.exchangeResults],
    events: [...s.events],
  };
}

type NewEvent =
  | { kind: 'bubble'; player: number; text: string; tone?: 'pass' | 'win' | 'play' | 'done' }
  | { kind: 'banner'; title: string; text?: string; tone: 'special' | 'info' | 'round' };

function emit(s: GameState, e: NewEvent) {
  s.eventSeq += 1;
  s.events.push({ ...e, id: s.eventSeq } as GameEvent);
  if (s.events.length > 30) s.events.splice(0, s.events.length - 30);
}

function deal(players: Player[], rnd: () => number) {
  const deck = shuffle(createDeck(), rnd);
  players.forEach((p, i) => {
    p.hand = sortHand(deck.slice(i * 8, i * 8 + 8));
    p.finished = false;
    p.specials = [];
  });
}

function nextNotFinished(s: GameState, from: number): number {
  for (let i = 1; i <= NUM_PLAYERS; i++) {
    const r = (from + i) % NUM_PLAYERS;
    if (!s.players[r].finished) return r;
  }
  return from;
}

/** Nächster Spieler im laufenden Stich; null = Stich ist zu Ende. */
function nextInTrick(s: GameState, from: number): number | null {
  for (let i = 1; i < NUM_PLAYERS; i++) {
    const r = (from + i) % NUM_PLAYERS;
    if (r === s.lastPlayer) return null;
    if (!s.players[r].finished && !s.passed[r]) return r;
  }
  return null;
}

/** Prüft Sonderankündigungen (3/4 Asse, 4 Zehner) und kündigt neue an. */
function checkSpecials(s: GameState, afterExchange: boolean) {
  for (const p of s.players) {
    const aces = p.hand.filter((c) => c.rank === 'A').length;
    const tens = p.hand.filter((c) => c.rank === '10').length;
    const found: SpecialKey[] = [];
    if (aces >= 4) found.push('aces4');
    else if (aces === 3) found.push('aces3');
    if (tens === 4) found.push('tens4');
    for (const key of found) {
      if (p.specials.includes(key)) continue;
      // 4 Asse ersetzt eine frühere 3-Asse-Ansage
      if (key === 'aces4') p.specials = p.specials.filter((k) => k !== 'aces3');
      p.specials.push(key);
      emit(s, {
        kind: 'banner',
        tone: 'special',
        title: `📣 ${p.name} hat ${SPECIAL_TEXT[key]}!`,
        text: afterExchange ? 'Frisch durch den Kartentausch dazugekommen.' : 'Ansage gleich nach dem Austeilen.',
      });
      emit(s, { kind: 'bubble', player: p.id, text: `${SPECIAL_TEXT[key]}! 😎`, tone: 'win' });
    }
  }
}

function endTrick(s: GameState, winner: number, byAce: boolean) {
  const leader = s.players[winner].finished ? nextNotFinished(s, winner) : winner;
  s.pendingLeader = leader;
  s.current = -1;
  if (!s.players[winner].finished) {
    emit(s, { kind: 'bubble', player: winner, text: byAce ? 'Ass! Stich geholt! 🔥' : 'Stich geholt!', tone: 'win' });
  }
}

function finishRound(s: GameState) {
  const last = s.players.find((p) => !p.finished)!;
  last.finished = true;
  s.finishOrder.push(last.id);
  s.finishOrder.forEach((pid, place) => {
    const p = s.players[pid];
    p.prevRole = p.role;
    p.role = ROLE_BY_PLACE[place];
  });
  s.phase = 'roundOver';
  s.current = -1;
  s.pendingLeader = null;
  const king = s.players[s.finishOrder[0]];
  emit(s, {
    kind: 'banner',
    tone: 'round',
    title: `Runde ${s.round} vorbei`,
    text: `👑 ${king.name} ist King – ${last.name} ist das Arschloch.`,
  });
}

// ---------------------------------------------------------------------------
// Öffentliche API

export function newGame(setup: PlayerSetup[], rnd: () => number = Math.random): GameState {
  const players: Player[] = setup.map((p, i) => ({
    id: i,
    name: p.name,
    isHuman: p.isHuman,
    hand: [],
    finished: false,
    role: null,
    prevRole: null,
    specials: [],
  }));
  deal(players, rnd);
  const starter = players.find((p) => p.hand.some((c) => c.id === '7-clubs'))!.id;
  const s: GameState = {
    round: 1,
    phase: 'playing',
    players,
    current: starter,
    pile: [],
    passed: [false, false, false, false],
    lastPlayer: null,
    pendingLeader: null,
    finishOrder: [],
    exchangeSteps: [],
    exchangeIndex: 0,
    exchangeResults: [],
    events: [],
    eventSeq: 0,
  };
  emit(s, {
    kind: 'banner',
    tone: 'round',
    title: 'Runde 1',
    text: `${players[starter].name} hat die ♣7 und fängt an.`,
  });
  checkSpecials(s, false);
  return s;
}

export function startNextRound(prev: GameState, rnd: () => number = Math.random): GameState {
  const s = clone(prev);
  s.round += 1;
  deal(s.players, rnd);
  s.pile = [];
  s.passed = [false, false, false, false];
  s.lastPlayer = null;
  s.pendingLeader = null;
  s.finishOrder = [];
  s.exchangeResults = [];
  s.exchangeIndex = 0;
  s.current = -1;

  const byRole = (r: Role) => s.players.find((p) => p.role === r)!;
  const king = byRole('King');
  const vize = byRole('Vize-King');
  const vizeA = byRole('Vize-Arschloch');
  const arsch = byRole('Arschloch');
  const exArschKing = king.prevRole === 'Arschloch';

  s.exchangeSteps = [
    {
      taker: king.id,
      giver: arsch.id,
      count: exArschKing ? 4 : 2,
      aceLimit: true,
      label: exArschKing
        ? `Vom Arschloch zum King! ${king.name} darf sich 4 Karten von ${arsch.name} aussuchen.`
        : `${king.name} (King) sucht sich 2 Karten von ${arsch.name} (Arschloch) aus.`,
    },
    {
      taker: vize.id,
      giver: vizeA.id,
      count: 1,
      aceLimit: false,
      label: `${vize.name} (Vize-King) sucht sich 1 Karte von ${vizeA.name} (Vize-Arschloch) aus.`,
    },
  ];
  s.phase = 'exchange';
  emit(s, { kind: 'banner', tone: 'round', title: `Runde ${s.round}`, text: 'Neue Karten – jetzt wird getauscht!' });
  checkSpecials(s, false);
  return s;
}

/** Prüft eine Tauschwahl. Gibt eine Fehlermeldung oder null zurück. */
export function validateExchange(s: GameState, step: ExchangeStep, taken: Card[], given: Card[]): string | null {
  const giverHand = s.players[step.giver].hand;
  const takerHand = s.players[step.taker].hand;
  if (taken.length !== step.count) return `Wähle genau ${step.count} Karte(n) aus.`;
  if (given.length !== step.count) return `Gib genau ${step.count} Karte(n) zurück.`;
  if (!taken.every((c) => giverHand.some((h) => h.id === c.id))) return 'Ungültige Karte gewählt.';
  if (!given.every((c) => takerHand.some((h) => h.id === c.id))) return 'Ungültige Karte abgegeben.';
  if (step.aceLimit && taken.filter((c) => c.rank === 'A').length > 1) return 'Der King darf maximal 1 Ass nehmen!';
  return null;
}

export function applyExchange(prev: GameState, taken: Card[], given: Card[]): GameState {
  const s = clone(prev);
  const step = s.exchangeSteps[s.exchangeIndex];
  const err = validateExchange(s, step, taken, given);
  if (err) throw new Error(err);
  const taker = s.players[step.taker];
  const giver = s.players[step.giver];
  const takenIds = new Set(taken.map((c) => c.id));
  const givenIds = new Set(given.map((c) => c.id));
  giver.hand = sortHand([...giver.hand.filter((c) => !takenIds.has(c.id)), ...given]);
  taker.hand = sortHand([...taker.hand.filter((c) => !givenIds.has(c.id)), ...taken]);
  s.exchangeResults.push({ ...step, taken, given });
  emit(s, { kind: 'bubble', player: taker.id, text: `${step.count}× getauscht 🔄`, tone: 'play' });
  s.exchangeIndex += 1;
  if (s.exchangeIndex >= s.exchangeSteps.length) beginPlay(s);
  return s;
}

function beginPlay(s: GameState) {
  s.phase = 'playing';
  const arsch = s.players.find((p) => p.role === 'Arschloch')!;
  s.current = arsch.id;
  emit(s, { kind: 'banner', tone: 'info', title: 'Los geht’s!', text: `${arsch.name} (Arschloch) eröffnet die Runde.` });
  checkSpecials(s, true);
}

export function playCards(prev: GameState, playerId: number, cards: Card[]): GameState {
  if (prev.phase !== 'playing' || prev.current !== playerId) return prev;
  const top = topOfPile(prev);
  if (!canBeat(cards, top)) return prev;
  const s = clone(prev);
  const p = s.players[playerId];
  const ids = new Set(cards.map((c) => c.id));
  if (cards.some((c) => !p.hand.some((h) => h.id === c.id))) return prev;
  p.hand = p.hand.filter((c) => !ids.has(c.id));
  s.pile.push({ player: playerId, cards });
  s.lastPlayer = playerId;
  emit(s, { kind: 'bubble', player: playerId, text: describePlay(cards), tone: 'play' });

  if (p.hand.length === 0) {
    p.finished = true;
    s.finishOrder.push(playerId);
    const place = s.finishOrder.length;
    emit(s, { kind: 'bubble', player: playerId, text: `Fertig! Platz ${place} 🎉`, tone: 'done' });
    if (s.finishOrder.length === NUM_PLAYERS - 1) {
      finishRound(s);
      return s;
    }
  }

  if (isAcePlay(cards)) {
    endTrick(s, playerId, true);
    return s;
  }
  const next = nextInTrick(s, playerId);
  if (next === null) endTrick(s, playerId, false);
  else s.current = next;
  return s;
}

export function passTurn(prev: GameState, playerId: number): GameState {
  if (prev.phase !== 'playing' || prev.current !== playerId || prev.pile.length === 0) return prev;
  const s = clone(prev);
  s.passed[playerId] = true;
  emit(s, { kind: 'bubble', player: playerId, text: 'Gepasst!', tone: 'pass' });
  const next = nextInTrick(s, playerId);
  if (next === null) endTrick(s, s.lastPlayer!, false);
  else s.current = next;
  return s;
}

/** Räumt einen beendeten Stich ab; der Gewinner eröffnet den nächsten. */
export function clearTrick(prev: GameState): GameState {
  if (prev.pendingLeader === null) return prev;
  const s = clone(prev);
  s.pile = [];
  s.passed = [false, false, false, false];
  s.lastPlayer = null;
  s.current = s.pendingLeader!;
  s.pendingLeader = null;
  return s;
}
