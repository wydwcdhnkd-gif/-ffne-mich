import { Card, RANK_ORDER, Rank, groupByRank, rankValue, sortHand } from './cards';
import { GameState, canAsk, topOfPile } from './engine';
import { canBeat } from './rules';

export type AiMove = { type: 'play'; cards: Card[] } | { type: 'pass' };

/**
 * Einfache, aber solide KI:
 * - Eröffnen: niedrigste Gruppe komplett ausspielen (Sets nicht aufbrechen), Asse zuletzt.
 * - Überstechen: möglichst günstige passende Gruppe ohne Aufbrechen; Asse nur gezielt.
 */
export function chooseMove(s: GameState, playerId: number, rnd: () => number = Math.random): AiMove {
  const hand = s.players[playerId].hand;
  const top = topOfPile(s);
  const groups = [...groupByRank(hand).entries()].map(([rank, cards]) => ({ rank, cards, v: rankValue(rank) }));
  groups.sort((a, b) => a.v - b.v);

  // Sicher ausmachen: passt der Rest der Hand komplett als eine Kombination?
  if (canBeat(hand, top)) return { type: 'play', cards: hand };

  if (!top) {
    const nonAce = groups.filter((g) => g.rank !== 'A');
    // Endspiel: bei zwei Gruppen zuerst die schwächere, Asse sichern den Stich
    const pick = nonAce[0] ?? groups[0];
    return { type: 'play', cards: pick.cards };
  }

  const n = top.cards.length;
  const tv = rankValue(top.cards[0].rank);
  const exact = groups.filter((g) => g.cards.length === n && g.v > tv);
  const breaking = groups.filter((g) => g.cards.length > n && g.v > tv);
  const opponentsLow = s.players.some((p) => p.id !== playerId && !p.finished && p.hand.length <= 2);
  const handSize = hand.length;

  const choose = (g: { rank: string; cards: Card[] }) => ({ type: 'play' as const, cards: g.cards.slice(0, n) });

  const exactNonAce = exact.filter((g) => g.rank !== 'A');
  if (exactNonAce.length) {
    const g = exactNonAce[0];
    // Hohe Karten (10) nicht auf sehr niedrige Stiche verschwenden – außer es eilt
    if (g.rank === '10' && tv <= 2 && handSize > 4 && !opponentsLow && rnd() < 0.5) return { type: 'pass' };
    return choose(g);
  }

  const breakNonAce = breaking.filter((g) => g.rank !== 'A');
  if (breakNonAce.length && (handSize <= 4 || opponentsLow || breakNonAce[0].v >= 5 || rnd() < 0.25)) {
    return choose(breakNonAce[0]);
  }

  const aces = groups.find((g) => g.rank === 'A' && g.cards.length >= n);
  if (aces) {
    // Ass spielen beendet den Stich – lohnt sich, wenn wenig Karten übrig oder Gegner knapp
    if (handSize - n <= 3 || opponentsLow || tv >= 5 || rnd() < 0.3) return choose(aces);
  }
  return { type: 'pass' };
}

/**
 * KI fragt beim Tausch blind nach Werten: von oben nach unten (Ass, 10, König …).
 * Sie merkt sich, was der Gegner nicht hat, und fragt nichts, das unmöglich ist
 * (alle 4 Karten eines Werts schon bei sich).
 */
export function chooseAsk(s: GameState): Rank | null {
  const step = s.exchangeSteps[s.exchangeIndex];
  if (!step) return null;
  const own = s.players[step.taker].hand;
  const missed = new Set(s.exchangeAsks.filter((a) => !a.hit).map((a) => a.rank));
  for (const rank of [...RANK_ORDER].reverse()) {
    if (missed.has(rank) || !canAsk(s, rank)) continue;
    const known = own.filter((c) => c.rank === rank).length + s.exchangeTaken.filter((c) => c.rank === rank).length;
    if (known >= 4) continue;
    return rank;
  }
  return null;
}

/** KI gibt die schwächsten Karten zurück (Paare und Asse möglichst behalten). */
export function chooseGiveBack(s: GameState): Card[] {
  const step = s.exchangeSteps[s.exchangeIndex];
  const takerHand = sortHand(s.players[step.taker].hand);
  const counts = new Map<string, number>();
  takerHand.forEach((c) => counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1));
  const ordered = [...takerHand].sort(
    (a, b) =>
      rankValue(a.rank) + (counts.get(a.rank)! > 1 ? 1.5 : 0) - (rankValue(b.rank) + (counts.get(b.rank)! > 1 ? 1.5 : 0)),
  );
  return [...ordered.filter((c) => c.rank !== 'A'), ...ordered.filter((c) => c.rank === 'A')].slice(0, step.count);
}
