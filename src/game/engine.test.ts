import { describe, expect, it } from 'vitest';
import { Card, RANK_ORDER, createDeck } from './cards';
import { chooseExchange, chooseMove } from './ai';
import { GameState, applyExchange, clearTrick, newGame, passTurn, playCards, startNextRound, validateExchange } from './engine';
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
        const choice = chooseExchange(g, step);
        expect(validateExchange(g, step, choice.taken, choice.given)).toBeNull();
        expect(choice.taken.filter((x) => x.rank === 'A').length).toBeLessThanOrEqual(step.aceLimit ? 1 : 4);
        if (g.players[step.taker].prevRole === 'Arschloch' && step.aceLimit) expect(step.count).toBe(4);
        g = applyExchange(g, choice.taken, choice.given);
        expect(g.players.every((p) => p.hand.length === 8)).toBe(true);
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

  it('King darf nicht zwei Asse nehmen', () => {
    let g = newGame(setup, seeded(5));
    g.players.forEach((p, i) => (p.role = (['King', 'Vize-King', 'Vize-Arschloch', 'Arschloch'] as const)[i]));
    g = startNextRound(g, seeded(9));
    const step = g.exchangeSteps[0];
    g.players[step.giver].hand = [c('A', 'hearts'), c('A', 'spades'), c('7'), c('8'), c('9'), c('J'), c('Q'), c('K')];
    const own = g.players[step.taker].hand.slice(0, 2);
    expect(validateExchange(g, step, [c('A', 'hearts'), c('A', 'spades')], own)).toMatch(/1 Ass/);
    expect(validateExchange(g, step, [c('A', 'hearts'), c('K')], own)).toBeNull();
  });

  it('Ansage bei 3 Assen nach dem Tausch', () => {
    let g = newGame(setup, seeded(5));
    g.players.forEach((p, i) => (p.role = (['King', 'Vize-King', 'Vize-Arschloch', 'Arschloch'] as const)[i]));
    g = startNextRound(g, seeded(11));
    const step = g.exchangeSteps[0];
    const king = g.players[step.taker];
    // King hat 2 Asse, Arschloch 1 Ass → nach Tausch 3 Asse
    const all = [...g.players[0].hand, ...g.players[3].hand].filter((x) => x.rank !== 'A');
    king.hand = [c('A', 'hearts'), c('A', 'spades'), ...all.slice(0, 6)];
    g.players[step.giver].hand = [c('A', 'clubs'), ...all.slice(6, 13)];
    king.specials = [];
    const taken = [c('A', 'clubs'), g.players[step.giver].hand[1]];
    const given = king.hand.slice(2, 4);
    g = applyExchange(g, taken, given);
    const step2 = g.exchangeSteps[1];
    const ch = chooseExchange(g, step2);
    g = applyExchange(g, ch.taken, ch.given);
    expect(g.players[step.taker].specials).toContain('aces3');
    expect(g.events.some((e) => e.kind === 'banner' && e.title.includes('3 Asse'))).toBe(true);
  });
});
