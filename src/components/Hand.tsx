import { useEffect, useRef, useState } from 'react';
import { Card } from '../game/cards';
import { PlayingCard } from './PlayingCard';

interface Props {
  cards: Card[];
  selected: Set<string>;
  playable: Set<string> | null;
  onToggle: (c: Card) => void;
}

/** Aufgefächerte Handkarten unten. */
export function Hand({ cards, selected, playable, onToggle }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = cards.length;
  const cardW = 62;
  const step = n > 1 ? Math.min(46, (width - cardW - 8) / (n - 1)) : 0;
  const total = cardW + step * (n - 1);
  const start = (width - total) / 2;

  return (
    <div className="hand" ref={ref}>
      {cards.map((c, i) => {
        const mid = (n - 1) / 2;
        const rot = (i - mid) * 3.2;
        const lift = Math.abs(i - mid) ** 2 * 0.45;
        const sel = selected.has(c.id);
        return (
          <PlayingCard
            key={c.id}
            card={c}
            size="lg"
            selected={sel}
            dimmed={playable !== null && !playable.has(c.id)}
            onClick={() => onToggle(c)}
            style={{
              left: start + i * step,
              transform: `translateY(${lift - (sel ? 30 : 0)}px) rotate(${sel ? rot * 0.4 : rot}deg)`,
              zIndex: i + 1,
              animationDelay: `${i * 70}ms`,
            }}
            className="hand__card"
          />
        );
      })}
    </div>
  );
}
