export type Suit = 'clubs' | 'spades' | 'hearts' | 'diamonds';
export type Rank = '7' | '8' | '9' | 'J' | 'Q' | 'K' | '10' | 'A';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = ['clubs', 'spades', 'hearts', 'diamonds'];

/** Rangfolge aufsteigend: 7 < 8 < 9 < Bube < Dame < König < 10 < Ass */
export const RANK_ORDER: Rank[] = ['7', '8', '9', 'J', 'Q', 'K', '10', 'A'];

export const SUIT_SYMBOL: Record<Suit, string> = {
  clubs: '♣',
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
};

export const SUIT_NAME: Record<Suit, string> = {
  clubs: 'Kreuz',
  spades: 'Pik',
  hearts: 'Herz',
  diamonds: 'Karo',
};

export const RANK_LABEL: Record<Rank, string> = {
  '7': '7',
  '8': '8',
  '9': '9',
  J: 'B',
  Q: 'D',
  K: 'K',
  '10': '10',
  A: 'A',
};

export const RANK_NAME: Record<Rank, string> = {
  '7': 'Sieben',
  '8': 'Acht',
  '9': 'Neun',
  J: 'Bube',
  Q: 'Dame',
  K: 'König',
  '10': 'Zehn',
  A: 'Ass',
};

export const RANK_NAME_PLURAL: Record<Rank, string> = {
  '7': 'Siebenen',
  '8': 'Achten',
  '9': 'Neunen',
  J: 'Buben',
  Q: 'Damen',
  K: 'Könige',
  '10': 'Zehner',
  A: 'Asse',
};

export const isRed = (s: Suit) => s === 'hearts' || s === 'diamonds';

export const rankValue = (r: Rank) => RANK_ORDER.indexOf(r);

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANK_ORDER) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sortiert nach Rang (aufsteigend), dann Farbe. */
export function sortHand(cards: Card[]): Card[] {
  return [...cards].sort(
    (a, b) => rankValue(a.rank) - rankValue(b.rank) || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit),
  );
}

export function cardLabel(c: Card): string {
  return `${SUIT_SYMBOL[c.suit]}${RANK_LABEL[c.rank]}`;
}

export function groupByRank(cards: Card[]): Map<Rank, Card[]> {
  const m = new Map<Rank, Card[]>();
  for (const c of sortHand(cards)) {
    const g = m.get(c.rank) ?? [];
    g.push(c);
    m.set(c.rank, g);
  }
  return m;
}

export const COMBO_NAME: Record<number, string> = {
  1: 'Einzelkarte',
  2: 'Paar',
  3: 'Drilling',
  4: 'Vierling',
};

export function describePlay(cards: Card[]): string {
  const r = cards[0].rank;
  if (cards.length === 1) return `${SUIT_NAME[cards[0].suit]} ${RANK_NAME[r]}`;
  const prefix = cards.length === 2 ? 'Zwei' : cards.length === 3 ? 'Drei' : 'Vier';
  return `${prefix} ${RANK_NAME_PLURAL[r]}`;
}

/** So fragt man beim Kartentausch nach einem Wert. */
export const ASK_PHRASE: Record<Rank, string> = {
  '7': 'Hast du eine Sieben?',
  '8': 'Hast du eine Acht?',
  '9': 'Hast du eine Neun?',
  J: 'Hast du einen Buben?',
  Q: 'Hast du eine Dame?',
  K: 'Hast du einen König?',
  '10': 'Hast du eine Zehn?',
  A: 'Hast du ein Ass?',
};
