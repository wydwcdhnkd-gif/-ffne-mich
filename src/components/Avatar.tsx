import { useId } from 'react';
import type { AvatarLook } from '../config';

/** Dunkelt eine Hex-Farbe ab (amt < 0) oder hellt sie auf (amt > 0). */
function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const f = (c: number) => clamp(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  const r = f(n >> 16);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

// Kopf: Zentrum (60,58), rx 25, ry 29 → Stirn ~29, Kinn ~87
const CURLS_TOP: [number, number, number][] = [
  [35, 50, 7],
  [37, 40, 8],
  [43, 31, 8.5],
  [52, 26, 9],
  [62, 24, 9],
  [72, 27, 9],
  [80, 33, 8.5],
  [85, 42, 7.5],
  [86, 51, 6.5],
  [48, 36, 7],
  [60, 33, 7.5],
  [71, 36, 7],
];

function Hair({ look, front }: { look: AvatarLook; front: boolean }) {
  const c = look.hairColor;
  const tip = look.hairTip ?? shade(c, 0.35);
  const hl = shade(c, 0.25);
  switch (look.hair) {
    case 'buzz':
      return front ? (
        <g>
          <path d="M35 54 C33 33 45 26 60 26 C75 26 87 33 85 54 C83 45 78 39 72 38 C66 36 54 36 48 38 C42 39 37 45 35 54Z" fill={c} />
          <path d="M35 54 C34 50 34 47 35 44 L37 56Z M85 54 C86 50 86 47 85 44 L83 56Z" fill={c} opacity={0.7} />
          <path d="M44 31 Q60 27 76 31" stroke={hl} strokeWidth={1.2} fill="none" opacity={0.6} />
        </g>
      ) : null;
    case 'curly':
    case 'frosted':
      if (!front) {
        return <path d="M30 62 C24 34 42 16 60 16 C80 16 96 34 90 62 Z" fill={c} />;
      }
      return (
        <g>
          {CURLS_TOP.map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={c} />
          ))}
          {CURLS_TOP.map(([x, y, r], i) => (
            <path
              key={`s${i}`}
              d={`M${x - r * 0.5} ${y} q${r * 0.3} ${-r * 0.6} ${r * 0.8} ${-r * 0.1}`}
              stroke={look.hair === 'frosted' ? tip : hl}
              strokeWidth={look.hair === 'frosted' ? 3 : 1.4}
              strokeLinecap="round"
              fill="none"
              opacity={look.hair === 'frosted' ? 0.95 : 0.7}
            />
          ))}
          {look.hair === 'frosted' &&
            CURLS_TOP.slice(1, 8).map(([x, y, r], i) => (
              <circle key={`t${i}`} cx={x + 1} cy={y - r * 0.45} r={r * 0.35} fill={tip} />
            ))}
        </g>
      );
    case 'wavy':
      if (!front) return <path d="M28 70 C20 36 40 14 62 14 C84 14 100 36 92 70 Z" fill={c} />;
      return (
        <g>
          <path
            d="M33 56 C28 34 42 18 62 18 C82 18 94 32 88 56 C86 46 82 42 78 40 C74 46 66 46 64 40 C60 47 52 47 50 41 C46 46 40 46 38 42 C35 46 34 51 33 56Z"
            fill={c}
          />
          <path d="M40 26 Q46 20 54 22 M58 20 Q66 16 74 21 M78 25 Q84 28 86 34" stroke={tip} strokeWidth={3} strokeLinecap="round" fill="none" />
          <path d="M42 36 Q48 30 56 32 M64 30 Q72 28 80 34" stroke={tip} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
          {/* Locke in die Stirn */}
          <path d="M50 41 C47 48 52 52 55 49" stroke={c} strokeWidth={4} strokeLinecap="round" fill="none" />
        </g>
      );
    case 'slick':
      if (!front) return null;
      return (
        <g>
          <path d="M33 56 C29 30 44 17 62 17 C80 17 92 30 87 56 C85 44 80 38 74 36 C64 33 54 33 46 36 C40 38 35 45 33 56Z" fill={c} />
          <path d="M42 34 Q52 22 70 21 M48 33 Q58 25 76 25 M56 32 Q66 27 82 32" stroke={hl} strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.75} />
        </g>
      );
    case 'quiff':
      if (!front) return null;
      return (
        <g>
          <path d="M34 55 C31 34 42 22 58 20 C68 17 80 20 85 30 C88 38 87 47 86 55 C84 46 79 40 72 38 C62 35 50 36 44 39 C39 42 36 48 34 55Z" fill={c} />
          <path d="M50 26 Q62 18 78 24" stroke={hl} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
      );
    case 'swept':
      if (!front) return null;
      return (
        <g>
          <path d="M34 54 C30 32 44 20 62 20 C80 20 90 32 86 52 C82 44 76 40 70 39 C62 44 50 46 40 44 C37 47 35 50 34 54Z" fill={c} />
          <path d="M44 30 Q58 24 76 30 M50 36 Q62 32 74 36" stroke={shade(c, 0.4)} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        </g>
      );
  }
}

function Beard({ look }: { look: AvatarLook }) {
  const c = look.beardColor;
  const jaw = 'M35 58 C35 80 46 93 60 93 C74 93 85 80 85 58 C82 69 76 76 68 77 C64 74 56 74 52 77 C44 76 38 69 35 58Z';
  return (
    <g>
      {look.beard === 'full' && <path d={jaw} fill={c} />}
      {look.beard === 'short' && <path d={jaw} fill={c} opacity={0.55} />}
      {look.beard === 'stubble' && <path d={jaw} fill={c} opacity={0.2} />}
      {look.beard === 'goatee' && (
        <>
          <path d={jaw} fill={c} opacity={0.18} />
          <path d="M51 79 Q60 76 69 79 Q68 90 60 91 Q52 90 51 79Z" fill={c} />
        </>
      )}
      {look.mustache && <path d="M47 70 Q53 64 60 67 Q67 64 73 70 Q66 68 60 70 Q54 68 47 70Z" fill={c} />}
    </g>
  );
}

function Mouth({ look }: { look: AvatarLook }) {
  switch (look.expression) {
    case 'smile':
      return <path d="M50 73 Q60 80 70 73" stroke="#6b2c22" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
    case 'grin':
      return (
        <g>
          <path d="M48 72 Q60 86 72 72 Z" fill="#5a1d1a" />
          <path d="M49.5 72.5 L70.5 72.5 L69 75.5 Q60 77 51 75.5Z" fill="#fff" />
        </g>
      );
    case 'tongue':
      return (
        <g>
          <path d="M47 72 Q60 88 73 72 Z" fill="#5a1d1a" />
          <path d="M48.5 72.5 L71.5 72.5 L70 75.5 Q60 77 50 75.5Z" fill="#fff" />
          <path d="M53 79 Q60 92 67 79 Q60 81 53 79Z" fill="#e86a7a" />
          <path d="M60 81 L60 86" stroke="#c94b5c" strokeWidth={1} />
        </g>
      );
    case 'open':
      return (
        <g>
          <ellipse cx={60} cy={77} rx={9} ry={8} fill="#5a1d1a" />
          <path d="M52 73.5 Q60 71 68 73.5 L67 76 Q60 74.5 53 76Z" fill="#fff" />
          <ellipse cx={60} cy={81.5} rx={6} ry={3.5} fill="#e86a7a" />
        </g>
      );
  }
}

function Outfit({ look }: { look: AvatarLook }) {
  const c = look.outfitColor;
  const dark = shade(c, -0.18);
  const body = 'M10 122 C12 101 32 91 60 91 C88 91 108 101 110 122 Z';
  switch (look.outfit) {
    case 'shirt-bowtie':
      return (
        <g>
          <path d={body} fill={c} />
          <path d="M48 91 L60 102 L72 91 L68 89 L60 96 L52 89Z" fill={dark} />
          <path d="M49 90 L56 104 L60 98Z M71 90 L64 104 L60 98Z" fill={c} stroke={dark} strokeWidth={0.8} />
          <path d="M60 110 L60 122" stroke={dark} strokeWidth={0.8} />
          <circle cx={60} cy={114} r={0.9} fill={dark} />
          <circle cx={60} cy={119} r={0.9} fill={dark} />
          {/* Fliege */}
          <path d="M60 99 L46 92 Q44 99 46 106 Z M60 99 L74 92 Q76 99 74 106 Z" fill="#141414" />
          <rect x={56.5} y={96} width={7} height={6} rx={2} fill="#262626" />
        </g>
      );
    case 'shirt-open':
      return (
        <g>
          <path d={body} fill={c} />
          <path d="M50 90 L60 110 L70 90 Z" fill={shade(look.skin, -0.06)} />
          <path d="M47 89 L55 106 L60 110 L52 92Z M73 89 L65 106 L60 110 L68 92Z" fill={shade(c, -0.08)} />
        </g>
      );
    case 'shirt-dark':
      return (
        <g>
          <path d={body} fill={c} />
          <path d="M51 90 L60 100 L69 90Z" fill={shade(look.skin, -0.06)} />
          <path d="M48 89 L56 102 L60 100 L52 91Z M72 89 L64 102 L60 100 L68 91Z" fill={shade(c, 0.15)} />
          <path d="M60 102 L60 122" stroke={shade(c, 0.2)} strokeWidth={0.8} />
          <circle cx={60} cy={108} r={0.9} fill={shade(c, 0.35)} />
          <circle cx={60} cy={115} r={0.9} fill={shade(c, 0.35)} />
        </g>
      );
    case 'tee':
      return (
        <g>
          <path d={body} fill={c} />
          <path d="M49 91 Q60 100 71 91" stroke={dark} strokeWidth={2.5} fill="none" />
        </g>
      );
    case 'hoodie':
      return (
        <g>
          <path d={body} fill={c} />
          <path d="M42 93 Q60 108 78 93" stroke={dark} strokeWidth={5} fill="none" strokeLinecap="round" />
          <path d="M54 102 L53 114 M66 102 L67 114" stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
        </g>
      );
  }
}

export function Avatar({ look, size = 64, className }: { look: AvatarLook; size?: number; className?: string }) {
  const clipId = useId().replace(/:/g, '');
  const skin = look.skin;
  const skinShade = shade(skin, -0.14);
  const brow = shade(look.hairColor, 0.05);
  return (
    <svg viewBox="9 10 102 102" width={size} height={size} className={className} aria-hidden>
      <defs>
        <clipPath id={clipId}>
          <circle cx={60} cy={60} r={58} />
        </clipPath>
      </defs>
      <circle cx={60} cy={60} r={58} fill={look.bg} />
      <g clipPath={`url(#${clipId})`}>
        <circle cx={60} cy={60} r={44} fill="#fff" opacity={0.18} />
        <Hair look={look} front={false} />
        <Outfit look={look} />
        <path d="M50 76 L50 93 Q60 98 70 93 L70 76Z" fill={skinShade} />
        {/* Ohren */}
        <ellipse cx={35} cy={61} rx={5} ry={7} fill={skin} />
        <ellipse cx={85} cy={61} rx={5} ry={7} fill={skin} />
        <ellipse cx={35} cy={61} rx={2.2} ry={3.5} fill={skinShade} />
        <ellipse cx={85} cy={61} rx={2.2} ry={3.5} fill={skinShade} />
        {/* Kopf */}
        <ellipse cx={60} cy={58} rx={25} ry={29} fill={skin} />
        <ellipse cx={47} cy={68} rx={5} ry={3} fill="#f08a7a" opacity={0.28} />
        <ellipse cx={73} cy={68} rx={5} ry={3} fill="#f08a7a" opacity={0.28} />
        <Beard look={look} />
        {/* Augen */}
        <ellipse cx={50} cy={57} rx={4.6} ry={3.6} fill="#fff" />
        <ellipse cx={70} cy={57} rx={4.6} ry={3.6} fill="#fff" />
        <circle cx={50.5} cy={57.3} r={2.5} fill="#3b2416" />
        <circle cx={70.5} cy={57.3} r={2.5} fill="#3b2416" />
        <circle cx={51.4} cy={56.4} r={0.9} fill="#fff" />
        <circle cx={71.4} cy={56.4} r={0.9} fill="#fff" />
        {/* Augenbrauen – kräftig */}
        <path d="M43 50.5 Q49 46.5 55.5 49.5" stroke={brow} strokeWidth={3} strokeLinecap="round" fill="none" />
        <path d="M64.5 49.5 Q71 46.5 77 50.5" stroke={brow} strokeWidth={3} strokeLinecap="round" fill="none" />
        {/* Nase */}
        <path d="M60 58 Q56.5 66 59 67.5 Q61.5 68.2 63.2 66.6" stroke={skinShade} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        <Mouth look={look} />
        <Hair look={look} front />
        {look.accessory === 'earring' && (
          <>
            <circle cx={84.5} cy={68} r={2.2} fill="none" stroke="#d9d9d9" strokeWidth={1.4} />
            <circle cx={84.5} cy={70.5} r={1.2} fill="#f4f4f4" />
          </>
        )}
        {look.accessory === 'glasses' && (
          <g stroke="#1b1b1b" strokeWidth={1.8} fill="rgba(255,255,255,0.15)">
            <rect x={41} y={51} width={17} height={12} rx={4} />
            <rect x={62} y={51} width={17} height={12} rx={4} />
            <path d="M58 56 L62 56" />
          </g>
        )}
        {look.accessory === 'cap' && (
          <g>
            <path d="M33 46 C33 24 46 18 60 18 C74 18 87 24 87 46 Z" fill="#c1121f" />
            <path d="M34 46 Q60 40 98 50 Q86 54 60 50 Q44 49 34 50Z" fill="#8a0d16" />
          </g>
        )}
      </g>
    </svg>
  );
}
