import type { CSSProperties } from 'react';
import { Card, RANK_LABEL, SUIT_SYMBOL, isRed } from '../game/cards';

interface Props {
  card?: Card;
  faceDown?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  disabled?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  style?: CSSProperties;
  className?: string;
}

export function PlayingCard({ card, faceDown, size = 'md', selected, disabled, dimmed, onClick, style, className }: Props) {
  const classes = ['card', `card--${size}`];
  if (faceDown || !card) classes.push('card--back');
  else classes.push(isRed(card.suit) ? 'card--red' : 'card--black');
  if (selected) classes.push('card--selected');
  if (dimmed) classes.push('card--dimmed');
  if (onClick && !disabled) classes.push('card--clickable');
  if (className) classes.push(className);

  if (faceDown || !card) {
    return (
      <div className={classes.join(' ')} style={style}>
        <div className="card__back-pattern">
          <span>🌿</span>
        </div>
      </div>
    );
  }
  const sym = SUIT_SYMBOL[card.suit];
  const label = RANK_LABEL[card.rank];
  return (
    <button
      type="button"
      className={classes.join(' ')}
      style={style}
      onClick={disabled ? undefined : onClick}
      disabled={disabled && !!onClick}
      aria-label={`${card.suit} ${card.rank}`}
    >
      <span className="card__corner card__corner--tl">
        <b>{label}</b>
        <i>{sym}</i>
      </span>
      <span className="card__center">{card.rank === 'A' ? <span className="card__ace">{sym}</span> : sym}</span>
      <span className="card__corner card__corner--br">
        <b>{label}</b>
        <i>{sym}</i>
      </span>
    </button>
  );
}
