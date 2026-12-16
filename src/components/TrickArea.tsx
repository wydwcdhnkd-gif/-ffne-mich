import { Play } from '../game/rules';
import { PlayingCard } from './PlayingCard';
import type { SeatPos } from './Seat';

const SEAT_OF: SeatPos[] = ['bottom', 'left', 'top', 'right'];
const ARROW_ROT: Record<SeatPos, number> = { right: 0, bottom: 90, left: 180, top: 270 };
/** Leichter Versatz Richtung des Spielers, der gelegt hat. */
const OFFSET: Record<SeatPos, [number, number]> = { bottom: [0, 10], left: [-12, 0], top: [0, -10], right: [12, 0] };

/** Deterministische „zufällige“ Drehung pro Karte, damit nichts flackert. */
function jitter(id: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h % 1000) / 1000) * 2 - 1; // -1 … 1
}

interface Props {
  pile: Play[];
  current: number;
  names: string[];
  clearing: boolean;
}

export function TrickArea({ pile, current, names, clearing }: Props) {
  const visible = pile.slice(-3);
  const top = pile[pile.length - 1];
  return (
    <div className={`trick ${clearing ? 'trick--clearing' : ''}`}>
      {visible.map((play, layer) => {
        const seat = SEAT_OF[play.player];
        const [ox, oy] = OFFSET[seat];
        const n = play.cards.length;
        return (
          <div
            key={`${play.player}-${play.cards[0].id}`}
            className={`trick__play ${layer === visible.length - 1 ? 'trick__play--top' : 'trick__play--under'}`}
            style={{ transform: `translate(${ox + (layer - visible.length + 1) * 4}px, ${oy - (visible.length - 1 - layer) * 6}px)` }}
          >
            {play.cards.map((c, i) => {
              const rot = (i - (n - 1) / 2) * 12 + jitter(c.id, layer + 7) * 8;
              const dx = (i - (n - 1) / 2) * 22 + jitter(c.id, 3) * 4;
              const dy = Math.abs(i - (n - 1) / 2) * 4 + jitter(c.id, 5) * 3;
              return (
                <PlayingCard
                  key={c.id}
                  card={c}
                  size="md"
                  className="trick__card"
                  style={{ transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }}
                />
              );
            })}
          </div>
        );
      })}
      {!top && current >= 0 && (
        <div className="trick__hint">
          Neuer Stich
          <b>{names[current]}</b>
        </div>
      )}
      {current >= 0 && (
        <div className="turn-arrow" style={{ transform: `rotate(${ARROW_ROT[SEAT_OF[current]]}deg)` }} aria-label="Am Zug">
          <svg viewBox="0 0 200 200" width={200} height={200}>
            <g className="turn-arrow__head">
              <circle cx={170} cy={100} r={15} fill="rgba(255,255,255,0.95)" stroke="#7d4f26" strokeWidth={2.5} />
              <path
                d="M162 100 L178 100 M172 93.5 L179 100 L172 106.5"
                stroke="#e76f51"
                strokeWidth={4.5}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}
