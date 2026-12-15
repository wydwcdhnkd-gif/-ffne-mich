/**
 * Hintergrund: Vogelperspektive auf eine Holz-Parkbank mit Gusseisen-Wangen,
 * Rasen, Kiesweg, Abendsonne und ein paar Requisiten (Aschenbecher, Feuerzeug,
 * Joints mit Rauch, Dosen). Reines SVG, flat/cartoon.
 */
const SLATS = [0, 1, 2, 3, 4, 5];
const BENCH = { x: 62, y: 282, w: 276, slat: 30, gap: 6 };

function Grass() {
  const tufts: [number, number][] = [
    [30, 120], [120, 70], [250, 110], [350, 60], [380, 200], [20, 300], [370, 560], [40, 600],
    [300, 690], [90, 760], [210, 210], [330, 760], [160, 640], [15, 470], [390, 420],
  ];
  return (
    <g>
      {tufts.map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y} l-4 -9 M${x} ${y} l0 -11 M${x} ${y} l4 -9`}
          stroke="#3f7a32"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.7}
        />
      ))}
      {[
        [70, 160, '#fff7b0'],
        [300, 150, '#ffffff'],
        [345, 640, '#ffd6e0'],
        [55, 700, '#fff7b0'],
        [230, 60, '#ffffff'],
      ].map(([x, y, c], i) => (
        <g key={`f${i}`} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 3.2} cy={Math.sin((a * Math.PI) / 180) * 3.2} r={2.6} fill={c as string} />
          ))}
          <circle r={1.8} fill="#f2a900" />
        </g>
      ))}
    </g>
  );
}

function Joint({ x, y, rot, smoke }: { x: number; y: number; rot: number; smoke?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 -2.2 L30 -3.6 L30 3.6 L0 2.2 Z" fill="#f6f1e4" stroke="#d6cdb6" strokeWidth={0.6} />
      <rect x={-6} y={-2.2} width={7} height={4.4} rx={1} fill="#d9b48a" />
      <path d="M30 -3.6 L34 -2 L34 2 L30 3.6 Z" fill="#7a6a58" />
      {smoke && <circle cx={34} cy={0} r={2} fill="#ff7b2e" className="ember" />}
    </g>
  );
}

function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="smoke">
      <circle className="smoke__puff smoke__puff--1" cx={0} cy={0} r={5} />
      <circle className="smoke__puff smoke__puff--2" cx={0} cy={0} r={6} />
      <circle className="smoke__puff smoke__puff--3" cx={0} cy={0} r={4.5} />
    </g>
  );
}

function Can({ x, y, color, rot = 0, lying }: { x: number; y: number; color: string; rot?: number; lying?: boolean }) {
  if (lying) {
    return (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <rect x={-18} y={-9} width={36} height={18} rx={4} fill={color} />
        <rect x={-18} y={-9} width={36} height={6} rx={3} fill="#fff" opacity={0.25} />
        <ellipse cx={18} cy={0} rx={3} ry={9} fill="#c9c9c9" />
        <rect x={-6} y={-9} width={8} height={18} fill="#fff" opacity={0.85} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={2} cy={3} rx={12} ry={12} fill="#000" opacity={0.18} />
      <circle r={11} fill={color} />
      <circle r={9} fill="#d4d4d4" />
      <circle r={7.5} fill="#bdbdbd" />
      <rect x={-3} y={-6} width={6} height={4} rx={2} fill="#8d8d8d" />
      <circle cx={0} cy={3} r={1.6} fill="#8d8d8d" />
    </g>
  );
}

export function ParkScene() {
  const { x, y, w, slat, gap } = BENCH;
  const benchH = SLATS.length * (slat + gap) - gap;
  return (
    <svg className="scene" viewBox="0 0 400 820" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fb04f" />
          <stop offset="1" stopColor="#5f9440" />
        </linearGradient>
        <radialGradient id="sun" cx="0.85" cy="0.05" r="0.9">
          <stop offset="0" stopColor="#ffd27a" stopOpacity={0.55} />
          <stop offset="0.5" stopColor="#ffb35c" stopOpacity={0.15} />
          <stop offset="1" stopColor="#ff9a3c" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c98c52" />
          <stop offset="1" stopColor="#a8703c" />
        </linearGradient>
        <pattern id="gravel" width="22" height="22" patternUnits="userSpaceOnUse">
          <rect width="22" height="22" fill="#d9c7a5" />
          <circle cx="4" cy="5" r="1.6" fill="#bfa984" />
          <circle cx="15" cy="9" r="1.2" fill="#c8b38e" />
          <circle cx="9" cy="17" r="1.8" fill="#b89f78" />
          <circle cx="19" cy="19" r="1" fill="#efe2c8" />
          <circle cx="11" cy="3" r="0.9" fill="#efe2c8" />
        </pattern>
      </defs>

      <rect width="400" height="820" fill="url(#grass)" />
      {/* Baumschatten */}
      <ellipse cx="40" cy="80" rx="110" ry="80" fill="#2e5a22" opacity={0.25} />
      <ellipse cx="380" cy="780" rx="120" ry="90" fill="#2e5a22" opacity={0.22} />
      <Grass />

      {/* Kiesweg unter der Bank */}
      <path
        d="M-20 560 C80 520 140 560 220 540 C300 520 350 480 430 500 L430 620 C350 600 300 650 220 660 C140 670 80 640 -20 680 Z"
        fill="url(#gravel)"
      />
      <path d="M-20 560 C80 520 140 560 220 540 C300 520 350 480 430 500" stroke="#a88f66" strokeWidth={3} fill="none" opacity={0.5} />
      <path d="M-20 680 C80 640 140 670 220 660 C300 650 350 600 430 620" stroke="#a88f66" strokeWidth={3} fill="none" opacity={0.5} />

      {/* Bank-Schatten */}
      <rect x={x + 14} y={y + 18} width={w} height={benchH + 14} rx={10} fill="#1f3a16" opacity={0.3} />

      {/* Rückenlehne (oben) */}
      <rect x={x - 4} y={y - 36} width={w + 8} height={13} rx={4} fill="url(#wood)" stroke="#7d4f26" strokeWidth={1.2} />
      <rect x={x - 4} y={y - 19} width={w + 8} height={11} rx={4} fill="url(#wood)" stroke="#7d4f26" strokeWidth={1.2} />

      {/* Sitzlatten */}
      {SLATS.map((i) => {
        const sy = y + i * (slat + gap);
        return (
          <g key={i}>
            <rect x={x} y={sy} width={w} height={slat} rx={5} fill="url(#wood)" stroke="#7d4f26" strokeWidth={1.2} />
            {/* Maserung */}
            <path
              d={`M${x + 12} ${sy + 9 + (i % 2) * 4} C${x + 80} ${sy + 4} ${x + 140} ${sy + 16} ${x + w - 20} ${sy + 8}`}
              stroke="#8f5c2e"
              strokeWidth={1}
              fill="none"
              opacity={0.45}
            />
            <path
              d={`M${x + 30} ${sy + 20} C${x + 100} ${sy + 24} ${x + 170} ${sy + 15} ${x + w - 40} ${sy + 21}`}
              stroke="#8f5c2e"
              strokeWidth={0.8}
              fill="none"
              opacity={0.35}
            />
            <ellipse cx={x + 60 + i * 31} cy={sy + 15} rx={4} ry={2} fill="#8a5a2c" opacity={0.4} />
            {/* Verwitterte Kante */}
            <rect x={x} y={sy} width={w} height={4} rx={2} fill="#e0a86b" opacity={0.45} />
            {/* Schrauben */}
            <circle cx={x + 14} cy={sy + 15} r={2} fill="#3b3b3b" />
            <circle cx={x + w - 14} cy={sy + 15} r={2} fill="#3b3b3b" />
          </g>
        );
      })}

      {/* Gusseisen-Wangen links/rechts */}
      {[x - 14, x + w + 2].map((ix, k) => (
        <g key={k}>
          <rect x={ix} y={y - 42} width={12} height={benchH + 52} rx={5} fill="#2b2f33" />
          <path
            d={`M${ix + 6} ${y - 30} c${k ? 10 : -10} 6 ${k ? 10 : -10} 18 0 22`}
            stroke="#2b2f33"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
          <path
            d={`M${ix + 6} ${y + benchH - 10} c${k ? 12 : -12} 4 ${k ? 12 : -12} 20 0 22`}
            stroke="#2b2f33"
            strokeWidth={5}
            fill="none"
            strokeLinecap="round"
          />
          <rect x={ix + 2} y={y - 40} width={3} height={benchH + 48} rx={1.5} fill="#4c535a" opacity={0.7} />
        </g>
      ))}

      {/* Aschenbecher mit Joints (links auf der Bank) */}
      <g transform={`translate(${x + 34} ${y + 30})`}>
        <ellipse cx={3} cy={4} rx={22} ry={21} fill="#000" opacity={0.2} />
        <circle r={21} fill="#9aa3ab" />
        <circle r={16} fill="#5f676e" />
        <circle r={14} fill="#4a5056" />
        <circle cx={-4} cy={3} r={3} fill="#8c8c8c" opacity={0.6} />
        <circle cx={5} cy={-2} r={2.2} fill="#a3a3a3" opacity={0.5} />
        <path d="M-3 6 l6 -2 l-1 4 z" fill="#efe9da" />
      </g>
      <Joint x={x + 44} y={y + 26} rot={-18} smoke />
      <Smoke x={x + 77} y={y + 15} />
      {/* Zweiter Joint, ein paar gedrehte auf Vorrat */}
      <Joint x={x + 20} y={y + 196} rot={8} />
      <Joint x={x + 24} y={y + 206} rot={-4} />

      {/* Feuerzeug (rechts unten auf der Bank) */}
      <g transform={`translate(${x + w - 46} ${y + 176}) rotate(-24)`}>
        <rect x={-8} y={-17} width={16} height={34} rx={4} fill="#e63946" />
        <rect x={-8} y={-17} width={6} height={34} rx={3} fill="#fff" opacity={0.25} />
        <rect x={-6} y={-24} width={12} height={8} rx={2} fill="#b8bcc2" />
        <circle cx={-1} cy={-20} r={2.6} fill="#6c7178" />
      </g>

      {/* Grinder */}
      <g transform={`translate(${x + w - 34} ${y + 34})`}>
        <ellipse cx={2} cy={3} rx={15} ry={15} fill="#000" opacity={0.2} />
        <circle r={14} fill="#3fa34d" />
        <circle r={10} fill="#348a40" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x={-1} y={-14} width={2} height={4} fill="#2a6e33" transform={`rotate(${a})`} />
        ))}
      </g>

      {/* Dosen im Gras / auf dem Weg */}
      <Can x={30} y={250} color="#2a9d8f" />
      <Can x={372} y={520} color="#e9c46a" />
      <Can x={352} y={548} color="#e76f51" />
      <Can x={60} y={600} color="#457b9d" lying rot={20} />

      {/* Kippen auf dem Kies */}
      <g opacity={0.8}>
        <rect x={200} y={600} width={9} height={3} rx={1.5} fill="#f2ead6" transform="rotate(25 200 600)" />
        <rect x={260} y={575} width={8} height={3} rx={1.5} fill="#d9b48a" transform="rotate(-40 260 575)" />
      </g>

      {/* Abendlicht */}
      <rect width="400" height="820" fill="url(#sun)" />
    </svg>
  );
}

/** Mittelpunkt der Bank in Prozent (für Positionierung der Tischmitte). */
export const BENCH_CENTER = {
  xPct: ((BENCH.x + BENCH.w / 2) / 400) * 100,
  yPct: ((BENCH.y + (SLATS.length * (BENCH.slat + BENCH.gap)) / 2) / 820) * 100,
};
