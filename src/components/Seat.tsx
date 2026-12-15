import type { AvatarLook } from '../config';
import { Player, Role, SPECIAL_TEXT } from '../game/engine';
import { Avatar } from './Avatar';
import { PlayingCard } from './PlayingCard';

export type SeatPos = 'bottom' | 'left' | 'top' | 'right';

export interface Bubble {
  id: number;
  text: string;
  tone?: string;
}

const ROLE_CLASS: Record<Role, string> = {
  King: 'role--king',
  'Vize-King': 'role--vking',
  'Vize-Arschloch': 'role--varsch',
  Arschloch: 'role--arsch',
};
const ROLE_ICON: Record<Role, string> = {
  King: '👑',
  'Vize-King': '🥈',
  'Vize-Arschloch': '🥉',
  Arschloch: '💩',
};

export function RoleBadge({ role, place }: { role: Role | null; place?: number }) {
  if (place !== undefined) {
    return <span className="role role--place">🏁 Platz {place}</span>;
  }
  if (!role) return <span className="role role--none">Neu</span>;
  return (
    <span className={`role ${ROLE_CLASS[role]}`}>
      {ROLE_ICON[role]} {role}
    </span>
  );
}

interface SeatProps {
  player: Player;
  look: AvatarLook;
  pos: SeatPos;
  active: boolean;
  passed: boolean;
  place?: number;
  bubble?: Bubble;
}

export function Seat({ player, look, pos, active, passed, place, bubble }: SeatProps) {
  const fanCount = Math.min(player.hand.length, 6);
  return (
    <div className={`seat seat--${pos} ${active ? 'seat--active' : ''} ${passed ? 'seat--passed' : ''} ${player.finished ? 'seat--finished' : ''}`}>
      <div className="seat__avatar-wrap">
        <Avatar look={look} size={62} className="seat__avatar" />
        <span className="seat__count" title="Karten auf der Hand">
          {player.hand.length}
        </span>
        {player.specials.length > 0 && (
          <span className="seat__special" title="Ansage">
            📣
          </span>
        )}
      </div>
      <div className="seat__name">{player.name}</div>
      <RoleBadge role={player.role} place={place} />
      {player.specials.length > 0 && (
        <div className="seat__specials">{player.specials.map((k) => SPECIAL_TEXT[k]).join(' · ')}</div>
      )}
      <div className="seat__fan">
        {Array.from({ length: fanCount }).map((_, i) => (
          <PlayingCard
            key={i}
            faceDown
            size="xs"
            style={{ transform: `rotate(${(i - (fanCount - 1) / 2) * 9}deg)`, marginLeft: i ? -14 : 0 }}
          />
        ))}
      </div>
      {bubble && (
        <div key={bubble.id} className={`bubble bubble--${pos} bubble--${bubble.tone ?? 'play'}`}>
          {bubble.text}
        </div>
      )}
    </div>
  );
}
