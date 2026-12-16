/**
 * ============================================================
 *  SPIEL-KONFIGURATION – hier kannst du alles bequem anpassen
 * ============================================================
 *
 *  PLAYERS: Reihenfolge = Sitzplatz
 *    [0] unten (du), [1] links, [2] oben, [3] rechts
 *  avatar: Schlüssel aus AVATARS (unten) – einfach tauschen,
 *          um einen anderen Jungen vom Foto zu nehmen.
 */
export const PLAYERS = [
  { name: 'Ich', avatar: 'fliege', isHuman: true },
  { name: 'Locke', avatar: 'locke', isHuman: false },
  { name: 'Frosty', avatar: 'frosty', isHuman: false },
  { name: 'Don', avatar: 'don', isHuman: false },
] as const;

/** Geschwindigkeit der KI und Animationen (Millisekunden). */
export const TIMING = {
  aiThinkMin: 700,
  aiThinkMax: 1300,
  trickClearDelay: 1300,
  bubbleDuration: 1700,
  bannerDuration: 2600,
};

export type HairStyle = 'buzz' | 'curly' | 'frosted' | 'wavy' | 'slick' | 'swept' | 'quiff';
export type BeardStyle = 'none' | 'stubble' | 'goatee' | 'full' | 'short';
export type Outfit = 'shirt-bowtie' | 'shirt-open' | 'shirt-dark' | 'tee' | 'hoodie';
export type Expression = 'grin' | 'smile' | 'smirk' | 'tongue' | 'open';
export type Accessory = 'earring' | 'glasses' | 'cap' | 'none';

export interface AvatarLook {
  /** Kurzbeschreibung – nur zur Orientierung */
  note: string;
  skin: string;
  hair: HairStyle;
  hairColor: string;
  /** Hellere Spitzen / Strähnen (optional) */
  hairTip?: string;
  beard: BeardStyle;
  mustache: boolean;
  beardColor: string;
  outfit: Outfit;
  outfitColor: string;
  expression: Expression;
  /** Augenfarbe (optional) */
  eyeColor?: string;
  accessory: Accessory;
  /** Goldkette um den Hals */
  chain?: boolean;
  bg: string;
}

/**
 * Avatar-Presets – lose inspiriert von den Jungs auf dem Foto (Frisur, Bart, Outfit),
 * bewusst keine 1:1-Kopie.
 * Farben sind normale CSS-Farben, Stile siehe Typen oben.
 */
export const AVATARS: Record<string, AvatarLook> = {
  fliege: {
    note: 'Vorne Mitte: kurzer Fade, Schnurrbart + Kinnbart, weißes Hemd mit schwarzer Fliege',
    skin: '#e2b08a',
    hair: 'buzz',
    hairColor: '#2b1d16',
    beard: 'goatee',
    mustache: true,
    beardColor: '#2b1d16',
    outfit: 'shirt-bowtie',
    outfitColor: '#f7f7f4',
    expression: 'grin',
    accessory: 'none',
    bg: '#f4c430',
  },
  locke: {
    note: 'Vorne links: wellige Locken mit hellen Spitzen, leichter Bart, schwarzes Hemd, Ring',
    skin: '#e8b994',
    hair: 'wavy',
    hairColor: '#3a2618',
    hairTip: '#a9825a',
    beard: 'short',
    mustache: true,
    beardColor: '#3a2618',
    outfit: 'shirt-dark',
    outfitColor: '#1d1d22',
    expression: 'smile',
    accessory: 'none',
    chain: true,
    bg: '#3d5a80',
  },
  frosty: {
    note: 'Hinten Mitte: Locken mit blondierten Spitzen, Schnurrbart + Kinnbart, Ohrring, dunkelblaues Hemd',
    skin: '#d9a47e',
    hair: 'frosted',
    hairColor: '#2a1b14',
    hairTip: '#d8c49a',
    beard: 'goatee',
    mustache: true,
    beardColor: '#2a1b14',
    outfit: 'shirt-dark',
    outfitColor: '#1f2f5c',
    expression: 'smirk',
    accessory: 'earring',
    chain: true,
    bg: '#b5179e',
  },
  don: {
    note: 'Ganz rechts: nach hinten gegelte Haare, Vollbart, weißes offenes Hemd',
    skin: '#d8a27c',
    hair: 'slick',
    hairColor: '#1c1411',
    beard: 'full',
    mustache: true,
    beardColor: '#1c1411',
    outfit: 'shirt-open',
    outfitColor: '#f3f1ec',
    expression: 'smile',
    accessory: 'none',
    chain: true,
    bg: '#2a9d8f',
  },
  // ---- weitere Jungs vom Foto, zum Austauschen ----
  vollbart: {
    note: 'Rechts Mitte: dunkle kurze Haare, gepflegter Vollbart, schwarzes Hemd',
    skin: '#dca983',
    hair: 'quiff',
    hairColor: '#1a1310',
    beard: 'full',
    mustache: true,
    beardColor: '#1a1310',
    outfit: 'shirt-dark',
    outfitColor: '#18181c',
    expression: 'grin',
    accessory: 'none',
    chain: true,
    bg: '#5e548e',
  },
  lockenkopf: {
    note: 'Hinten links: dunkle Locken, Bart, weißes Hemd',
    skin: '#d39c74',
    hair: 'curly',
    hairColor: '#1e1510',
    beard: 'short',
    mustache: true,
    beardColor: '#1e1510',
    outfit: 'shirt-open',
    outfitColor: '#f5f3ee',
    expression: 'smile',
    accessory: 'none',
    chain: true,
    bg: '#e76f51',
  },
  blondi: {
    note: 'Ganz links: blonde Haare, glattrasiert, helles Hemd',
    skin: '#f1c9a5',
    hair: 'swept',
    hairColor: '#d9b66a',
    beard: 'stubble',
    mustache: false,
    beardColor: '#b8955a',
    outfit: 'shirt-open',
    outfitColor: '#e9eef2',
    expression: 'smile',
    accessory: 'none',
    bg: '#4895ef',
  },
};
