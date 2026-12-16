import { describe, expect, it } from 'vitest';
import { Card, RANK_ORDER, createDeck } from './cards';
import { chooseAsk, chooseGiveBack, chooseMove } from './ai';
import { GameState, askForRank, canAsk, clearTrick, giveBack, newGame, passTurn, playCards, startNextRound } from './engine';

/** Kompletter KI-Tauschschritt: so lange fragen, bis genug Karten da sind, dann zurückgeben. */
function aiExchangeStep(g: GameState): GameState {
  const step = g.exchangeSteps[g.exchangeIndex];
  let guard = 0;
  while (g.exchangeTaken.length < step.count && guard++ < 20) {
    const r = chooseAsk(g);
    if (!r) throw new Error('KI weiß nicht, was sie fragen soll');
    g = askForRank(g, r);
  }
  return giveBack(g, chooseGiveBack(g));
}
import { canBeat } from './rules';

const setup = [
  { name: 'Ich', isHuman: false },
  { name: 'A', isHuman: false },
  { name: 'B', isHuman: false },
  { name: 'C', isHuman: false },
];

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const c = (rank: Card['rank'], suit: Card['suit'] = 'hearts'): Card => ({ id: `${rank}-${suit}`, rank, suit });

describe('Rangfolge', () => {
  it('10 schlägt König, Ass ist am höchsten', () => {
    expect(RANK_ORDER.indexOf('10')).toBeGreaterThan(RANK_ORDER.indexOf('K'));
    expect(RANK_ORDER[RANK_ORDER.length - 1]).toBe('A');
    expect(createDeck()).toHaveLength(32);
  });

  it('Stichzwang: gleiche Anzahl, höherer Wert', () => {
    const pair8 = { player: 0, cards: [c('8', 'hearts'), c('8', 'clubs')] };
    expect(canBeat([c('9', 'hearts'), c('9', 'clubs')], pair8)).toBe(true);
    expect(canBeat([c('9')], pair8)).toBe(false);
    expect(canBeat([c('7', 'hearts'), c('7', 'clubs')], pair8)).toBe(false);
    expect(canBeat([c('10')], { player: 0, cards: [c('K')] })).toBe(true);
    expect(canBeat([c('K')], { player: 0, cards: [c('10')] })).toBe(false);
    expect(canBeat([c('9'), c('8')], null)).toBe(false);
  });
});

describe('Spielablauf', () => {
  it('Kreuz-7-Besitzer beginnt', () => {
    const g = newGame(setup, seeded(1));
    expect(g.players[g.current].hand.some((x) => x.id === '7-clubs')).toBe(true);
  });

  it('Ass beendet den Stich sofort, Leger eröffnet neu', () => {
    let g = newGame(setup, seeded(2));
    const p = g.current;
    // Ass in die Hand des Startspielers schmuggeln
    g.players[p].hand = [c('A', 'spades'), c('7', 'clubs'), c('8')];
    g = playCards(g, p, [g.players[p].hand[0]]);
    expect(g.pendingLeader).toBe(p);
    g = clearTrick(g);
    expect(g.current).toBe(p);
    expect(g.pile).toHaveLength(0);
  });

  it('Stich endet, wenn alle anderen passen', () => {
    let g = newGame(setup, seeded(3));
    const p = g.current;
    const card = g.players[p].hand.find((x) => x.rank !== 'A')!;
    g = playCards(g, p, [card]);
    for (let i = 0; i < 3; i++) g = passTurn(g, g.current);
    expect(g.pendingLeader).toBe(p);
  });

  it('simuliert viele komplette Runden inkl. Tausch ohne Fehler', () => {
    const rnd = seeded(42);
    let g: GameState = newGame(setup, rnd);
    let rounds = 0;
    let steps = 0;
    while (rounds < 60 && steps < 100000) {
      steps++;
      if (g.phase === 'roundOver') {
        const roles = g.players.map((p) => p.role).sort();
        expect(roles).toEqual(['Arschloch', 'King', 'Vize-Arschloch', 'Vize-King']);
        rounds++;
        g = startNextRound(g, rnd);
        // Karten bleiben vollständig
        expect(g.players.reduce((n, p) => n + p.hand.length, 0)).toBe(32);
        continue;
      }
      if (g.phase === 'exchange') {
        const step = g.exchangeSteps[g.exchangeIndex];
        if (g.players[step.taker].prevRole === 'Arschloch' && step.aceLimit) expect(step.count).toBe(4);
        g = aiExchangeStep(g);
        const rec = g.exchangeResults[g.exchangeResults.length - 1];
        expect(rec.taken).toHaveLength(step.count);
        if (step.aceLimit) expect(rec.taken.filter((x) => x.rank === 'A').length).toBeLessThanOrEqual(1);
        expect(g.players.reduce((n, p) => n + p.hand.length, 0)).toBe(32);
        if (g.phase === 'playing') expect(g.players.every((p) => p.hand.length === 8)).toBe(true);
        continue;
      }
      if (g.pendingLeader !== null) {
        g = clearTrick(g);
        continue;
      }
      const pid = g.current;
      const move = chooseMove(g, pid, rnd);
      const before = g;
      g = move.type === 'play' ? playCards(g, pid, move.cards) : passTurn(g, pid);
      expect(g).not.toBe(before); // jeder KI-Zug muss gültig sein
    }
    expect(rounds).toBe(60);
  });

  it('Blind fragen: Treffer muss abgegeben werden, Fehlschlag nicht; max. 1 Ass für den King', () => {
    let g = newGame(setup, seeded(5));
    g.players.forEach((p, i) => (p.role = (['King', 'Vize-King', 'Vize-Arschloch', 'Arschloch'] as const)[i]));
    g = startNextRound(g, seeded(9));
    const step = g.exchangeSteps[0];
    const king = g.players[step.taker];
    const pool = [...g.players[0].hand, ...g.players[3].hand].filter((x) => x.rank !== 'A' && x.rank !== '10');
    king.hand = pool.slice(0, 8);
    g.players[step.giver].hand = [c('A', 'hearts'), c('A', 'spades'), ...pool.slice(8, 14)];
    const giverSize = g.players[step.giver].hand.length;
    // Hat er keine Zehn → nichts passiert außer „Hab ich nicht“
    g = askForRank(g, '10');
    expect(g.exchangeTaken).toHaveLength(0);
    expect(g.exchangeAsks).toEqual([{ rank: '10', hit: false }]);
    // Ass → muss er abgeben
    g = askForRank(g, 'A');
    expect(g.exchangeTaken.map((x) => x.rank)).toEqual(['A']);
    expect(g.players[step.giver].hand.filter((x) => x.rank === 'A')).toHaveLength(1);
    // Zweites Ass ist gesperrt
    expect(canAsk(g, 'A')).toBe(false);
    expect(askForRank(g, 'A')).toBe(g);
    g = askForRank(g, pool[8].rank);
    expect(g.exchangeTaken).toHaveLength(2);
    expect(canAsk(g, '7')).toBe(false);
    g = giveBack(g, king.hand.slice(0, 2));
    expect(g.exchangeIndex).toBe(1);
    expect(g.players[step.taker].hand).toHaveLength(8);
    expect(g.players[step.giver].hand).toHaveLength(giverSize);
  });

  it('Ansage bei 3 Assen nach dem Tausch', () => {
    let g = newGame(setup, seeded(5));
    g.players.forEach((p, i) => (p.role = (['King', 'Vize-King', 'Vize-Arschloch', 'Arschloch'] as const)[i]));
    g = startNextRound(g, seeded(11));
    const step = g.exchangeSteps[0];
    const king = g.players[step.taker];
    const all = [...g.players[0].hand, ...g.players[3].hand].filter((x) => x.rank !== 'A');
    king.hand = [c('A', 'hearts'), c('A', 'spades'), ...all.slice(0, 6)];
    g.players[step.giver].hand = [c('A', 'clubs'), ...all.slice(6, 13)];
    king.specials = [];
    g = askForRank(g, 'A');
    g = askForRank(g, g.players[step.giver].hand[0].rank);
    g = giveBack(g, g.players[step.taker].hand.filter((x) => x.rank !== 'A').slice(0, 2));
    g = aiExchangeStep(g);
    expect(g.players[step.taker].specials).toContain('aces3');
    expect(g.events.some((e) => e.kind === 'banner' && e.title.includes('3 Asse'))).toBe(true);
  });
});
