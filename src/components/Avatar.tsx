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
  const lip = shade(look.skin, -0.38);
  switch (look.expression) {
    case 'smirk':
      return (
        <g>
          <path d="M52 75.5 Q59 80 68.5 72.5 Q60 77 52 75.5Z" fill="#a8463f" />
          <path d="M52 75.5 Q59 80 68.5 72.5" stroke={lip} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <path d="M68.5 72.5 q1.4 -0.4 1.8 -1.8" stroke={lip} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'grin':
    case 'tongue':
    case 'open':
      // freundliches Lächeln mit etwas Zähnen
      return (
        <g>
          <path d="M51 73.2 Q60 82 69 73.2 Q60 75.4 51 73.2Z" fill="#6b2a24" />
          <path d="M52.6 73.8 Q60 75.6 67.4 73.8 L66.4 75.6 Q60 77 53.6 75.6Z" fill="#fff" />
          <path d="M51 73.2 Q60 82 69 73.2" stroke={lip} strokeWidth={1.3} fill="none" strokeLinecap="round" />
        </g>
      );
    case 'smile':
    default:
      return (
        <g>
          <path d="M51.5 73.5 Q60 81 68.5 73.5 Q60 76.8 51.5 73.5Z" fill="#a8463f" />
          <path d="M51.5 73.5 Q60 81 68.5 73.5" stroke={lip} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <path d="M55 79 Q60 80.6 65 79" stroke={shade(look.skin, -0.12)} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.7} />
        </g>
      );
  }
}

function Eyes({ look }: { look: AvatarLook }) {
  const lid = shade(look.hairColor, 0.1);
  const iris = look.eyeColor ?? '#4a2c1a';
  return (
    <g>
      {[50, 70].map((x) => (
        <g key={x}>
          <path d={`M${x - 5} 57.5 Q${x} 52.6 ${x + 5} 57.5 Q${x} 61 ${x - 5} 57.5Z`} fill="#fff" />
          <circle cx={x + 0.3} cy={57.3} r={2.7} fill={iris} />
          <circle cx={x + 0.3} cy={57.3} r={1.3} fill="#140b06" />
          <circle cx={x + 1.3} cy={56.2} r={0.85} fill="#fff" />
          <path d={`M${x - 5.4} 57.4 Q${x} 52.2 ${x + 5.4} 57.4`} stroke={lid} strokeWidth={1.5} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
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
        {look.chain && (
          <g>
            <path d="M45 92 Q60 112 75 92" stroke="#8a6a12" strokeWidth={3.6} fill="none" strokeLinecap="round" />
            <path d="M45 92 Q60 112 75 92" stroke="#f4c430" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeDasharray="2.2 1.4" />
            <circle cx={60} cy={103.5} r={3.4} fill="#f4c430" stroke="#8a6a12" strokeWidth={1} />
          </g>
        )}
        <path d="M50 76 L50 93 Q60 98 70 93 L70 76Z" fill={skinShade} />
        {/* Ohren */}
        <ellipse cx={35} cy={61} rx={5} ry={7} fill={skin} />
        <ellipse cx={85} cy={61} rx={5} ry={7} fill={skin} />
        <ellipse cx={35} cy={61} rx={2.2} ry={3.5} fill={skinShade} />
        <ellipse cx={85} cy={61} rx={2.2} ry={3.5} fill={skinShade} />
        {/* Kopf */}
        <ellipse cx={60} cy={58} rx={25} ry={29} fill={skin} />
        {/* leichte Schattierung + Wangen */}
        <path d="M35 58 C35 76 46 87 60 87 C74 87 85 76 85 58 C83 74 73 83 60 83 C47 83 37 74 35 58Z" fill={skinShade} opacity={0.35} />
        <ellipse cx={46} cy={67} rx={4.5} ry={2.6} fill="#f08a7a" opacity={0.22} />
        <ellipse cx={74} cy={67} rx={4.5} ry={2.6} fill="#f08a7a" opacity={0.22} />
        <Beard look={look} />
        <Eyes look={look} />
        {/* Augenbrauen – kräftig */}
        <path d="M43.5 50.5 Q49 47.2 55.5 49.6" stroke={brow} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        <path d="M64.5 49.6 Q71 47.2 76.5 50.5" stroke={brow} strokeWidth={2.6} strokeLinecap="round" fill="none" />
        {/* Nase */}
        <path d="M57.2 66.4 Q60 68.4 62.8 66.4" stroke={skinShade} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <path d="M60.5 59 Q62 63 61.2 65" stroke={skinShade} strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.6} />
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
