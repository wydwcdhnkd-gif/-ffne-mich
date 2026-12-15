import { Card, rankValue } from './cards';

export interface Play {
  player: number;
  cards: Card[];
}

/** Prüft, ob die Karten eine gültige Kombination sind (1–4 Karten gleichen Rangs). */
export function isCombo(cards: Card[]): boolean {
  if (cards.length < 1 || cards.length > 4) return false;
  return cards.every((c) => c.rank === cards[0].rank);
}

/**
 * Darf `cards` auf den aktuellen Stich (`top`) gelegt werden?
 * - Neuer Stich (top = null): jede Kombination ist erlaubt.
 * - Sonst: gleiche Anzahl Karten und höherer Rang.
 */
export function canBeat(cards: Card[], top: Play | null): boolean {
  if (!isCombo(cards)) return false;
  if (!top) return true;
  if (cards.length !== top.cards.length) return false;
  return rankValue(cards[0].rank) > rankValue(top.cards[0].rank);
}

export const isAcePlay = (cards: Card[]) => cards.length > 0 && cards[0].rank === 'A';

/** Liefert alle Karten-IDs der Hand, die Teil irgendeines gültigen Zugs sein könnten. */
export function playableCardIds(hand: Card[], top: Play | null): Set<string> {
  const ids = new Set<string>();
  for (const c of hand) {
    const same = hand.filter((h) => h.rank === c.rank);
    if (!top) {
      ids.add(c.id);
    } else if (same.length >= top.cards.length && rankValue(c.rank) > rankValue(top.cards[0].rank)) {
      ids.add(c.id);
    }
  }
  return ids;
}
