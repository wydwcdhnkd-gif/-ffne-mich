import type { AvatarLook } from '../config';
import { Avatar } from './Avatar';
import { PlayingCard } from './PlayingCard';

const DECO = [
  { id: 'A-spades', suit: 'spades', rank: 'A' },
  { id: '10-hearts', suit: 'hearts', rank: '10' },
  { id: 'K-clubs', suit: 'clubs', rank: 'K' },
  { id: '7-diamonds', suit: 'diamonds', rank: '7' },
] as const;

export function StartScreen({
  names,
  looks,
  musicOn,
  onPlay,
  onRules,
  onStats,
  onToggleMusic,
}: {
  names: string[];
  looks: AvatarLook[];
  musicOn: boolean;
  onPlay: () => void;
  onRules: () => void;
  onStats: () => void;
  onToggleMusic: () => void;
}) {
  return (
    <div className="start">
      <div className="start__cards">
        {DECO.map((c, i) => (
          <PlayingCard key={c.id} card={{ ...c }} size="lg" className={`start__card start__card--${i}`} />
        ))}
      </div>
      <div className="logo">
        <span className="logo__word">Arschloch</span>
        <span className="logo__sub">Street Edition</span>
      </div>
      <div className="start__crew">
        {looks.map((l, i) => (
          <div key={i} className="start__member" style={{ animationDelay: `${i * 0.12}s` }}>
            <Avatar look={l} size={i === 0 ? 70 : 58} />
            <span>{names[i]}</span>
          </div>
        ))}
      </div>
      <button className="btn btn--play" onClick={onPlay}>
        Spielen
      </button>
      <div className="start__row">
        <button className="btn btn--ghost" onClick={onRules}>
          Regeln
        </button>
        <button className="btn btn--ghost" onClick={onStats}>
          Statistik
        </button>
        <button className="btn btn--ghost" onClick={onToggleMusic} aria-pressed={musicOn}>
          {musicOn ? 'Musik: an' : 'Musik: aus'}
        </button>
      </div>
      <small className="start__foot">1 Spieler · 3 Gegner · 32 Karten</small>
    </div>
  );
}
