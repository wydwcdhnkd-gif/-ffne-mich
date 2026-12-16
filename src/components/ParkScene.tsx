/**
 * Hintergrund: nächtliche Straßenecke von oben. Eine abgerockte Holzbank mit
 * Graffiti steht auf dem Gehweg unter einer Straßenlaterne, daneben Straße,
 * Gullydeckel, Mülleimer, Spraydosen, Boombox und Tags auf dem Asphalt.
 * Auf der Bank: Aschenbecher mit Joint (Glut im Aschenbecher), Feuerzeug.
 * Reines SVG, flat/cartoon.
 */
const SLATS = [0, 1, 2, 3, 4, 5];
const BENCH = { x: 62, y: 282, w: 276, slat: 30, gap: 6 };

function Tag({ x, y, rot, text, fill, stroke, size = 22, opacity = 0.85 }: { x: number; y: number; rot: number; text: string; fill: string; stroke: string; size?: number; opacity?: number }) {
  return (
    <text
      x={x}
      y={y}
      transform={`rotate(${rot} ${x} ${y})`}
      fontFamily="'Permanent Marker', 'Lilita One', cursive"
      fontSize={size}
      fill={fill}
      stroke={stroke}
      strokeWidth={size / 9}
      paintOrder="stroke"
      opacity={opacity}
      textAnchor="middle"
    >
      {text}
    </text>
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
        <pattern id="asphalt" width="30" height="30" patternUnits="userSpaceOnUse">
          <rect width="30" height="30" fill="#2a2c30" />
          <circle cx="4" cy="6" r="1" fill="#3a3d42" />
          <circle cx="19" cy="11" r="0.8" fill="#1f2124" />
          <circle cx="11" cy="22" r="1.2" fill="#35383d" />
          <circle cx="26" cy="26" r="0.7" fill="#43464c" />
          <circle cx="23" cy="3" r="0.6" fill="#1c1e21" />
        </pattern>
        <pattern id="slabs" width="80" height="80" patternUnits="userSpaceOnUse">
          <rect width="80" height="80" fill="#5d6066" />
          <rect x="1.5" y="1.5" width="77" height="77" fill="#686b71" />
          <circle cx="22" cy="30" r="1.3" fill="#56595f" />
          <circle cx="58" cy="61" r="1.6" fill="#56595f" />
          <path d="M60 4 l-6 14 l4 9" stroke="#505358" strokeWidth="1" fill="none" />
        </pattern>
        <radialGradient id="lamp" cx="0.5" cy="0.47" r="0.62">
          <stop offset="0" stopColor="#ffcf73" stopOpacity={0.42} />
          <stop offset="0.45" stopColor="#ffb44d" stopOpacity={0.16} />
          <stop offset="1" stopColor="#ffb44d" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="night" cx="0.5" cy="0.47" r="0.75">
          <stop offset="0.45" stopColor="#05060a" stopOpacity={0} />
          <stop offset="1" stopColor="#05060a" stopOpacity={0.7} />
        </radialGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a6a42" />
          <stop offset="1" stopColor="#7b5131" />
        </linearGradient>
      </defs>

      {/* Straße oben mit Markierung */}
      <rect width="400" height="820" fill="url(#asphalt)" />
      <path d="M-10 72 H410" stroke="#d9d4c0" strokeWidth={5} strokeDasharray="34 26" opacity={0.55} />
      <path d="M-10 128 H410" stroke="#c9a227" strokeWidth={3} opacity={0.45} />

      {/* Gehweg mit Bordstein */}
      <rect x="0" y="150" width="400" height="460" fill="url(#slabs)" />
      <rect x="0" y="144" width="400" height="10" fill="#8a8d93" />
      <rect x="0" y="152" width="400" height="3" fill="#3c3e42" opacity={0.6} />
      <rect x="0" y="606" width="400" height="8" fill="#8a8d93" />

      {/* Tags auf dem Boden */}
      <g opacity={0.9}>
        <path d="M30 610 l10 -22 l12 14 l10 -20 l10 20 l12 -14 l10 22 z" fill="none" stroke="#f4c430" strokeWidth={4} strokeLinejoin="round" transform="rotate(-10 60 600)" />
        <Tag x={300} y={188} rot={-6} text="KINGZ" fill="#ff4fa3" stroke="#14151a" size={30} />
        <Tag x={80} y={186} rot={4} text="ASS!" fill="#43d9ad" stroke="#14151a" size={22} />
        <Tag x={320} y={600} rot={-4} text="BANK BOYZ" fill="#f4c430" stroke="#14151a" size={20} opacity={0.75} />
      </g>

      {/* Gullydeckel auf der Straße */}
      <g transform="translate(330 100)">
        <ellipse rx={22} ry={18} fill="#1b1c1f" />
        <ellipse rx={19} ry={15} fill="#3a3c40" />
        {[-10, -5, 0, 5, 10].map((d) => (
          <rect key={d} x={-16} y={d - 1} width={32} height={2} fill="#26282b" />
        ))}
      </g>

      {/* Straßenlaterne (Mast, Arm, Leuchte) */}
      <g>
        <circle cx={372} cy={238} r={9} fill="#24262a" />
        <circle cx={372} cy={238} r={5} fill="#3b3e43" />
        <rect x={300} y={235} width={72} height={6} rx={3} fill="#24262a" />
        <ellipse cx={300} cy={238} rx={14} ry={9} fill="#2d3035" />
        <ellipse cx={300} cy={238} rx={9} ry={5} fill="#ffe7a3" className="lamp-bulb" />
      </g>

      {/* Mülleimer */}
      <g transform="translate(26 470)">
        <circle r={19} fill="#1f4d3a" />
        <circle r={15} fill="#163a2b" />
        <circle r={12} fill="#111" />
        <rect x={-6} y={-8} width={9} height={6} rx={1} fill="#c9c9c9" transform="rotate(20)" />
        <circle cx={4} cy={4} r={3} fill="#d34a3a" />
      </g>

      {/* Spraydosen */}
      <g transform="translate(372 505) rotate(70)">
        <rect x={-16} y={-6} width={30} height={12} rx={5} fill="#ff4fa3" />
        <rect x={14} y={-4} width={5} height={8} rx={1.5} fill="#ddd" />
        <rect x={-16} y={-6} width={30} height={4} rx={2} fill="#fff" opacity={0.25} />
      </g>
      <g transform="translate(352 528) rotate(-30)">
        <rect x={-16} y={-6} width={30} height={12} rx={5} fill="#43d9ad" />
        <rect x={14} y={-4} width={5} height={8} rx={1.5} fill="#ddd" />
      </g>

      {/* Boombox */}
      <g transform="translate(46 575) rotate(-8)">
        <rect x={-30} y={-15} width={60} height={30} rx={6} fill="#1b1c20" />
        <rect x={-26} y={-11} width={52} height={22} rx={4} fill="#2c2e33" />
        <circle cx={-14} cy={0} r={8} fill="#111" stroke="#666" strokeWidth={1.5} />
        <circle cx={14} cy={0} r={8} fill="#111" stroke="#666" strokeWidth={1.5} />
        <circle cx={-14} cy={0} r={3} fill="#555" />
        <circle cx={14} cy={0} r={3} fill="#555" />
        <rect x={-5} y={-8} width={10} height={4} rx={1} fill="#43d9ad" opacity={0.8} />
        <path d="M-24 -15 Q0 -26 24 -15" stroke="#888" strokeWidth={2.5} fill="none" />
      </g>

      {/* Kippen */}
      <g opacity={0.85}>
        <rect x={150} y={590} width={9} height={3} rx={1.5} fill="#f2ead6" transform="rotate(25 150 590)" />
        <rect x={250} y={170} width={8} height={3} rx={1.5} fill="#d9b48a" transform="rotate(-40 250 170)" />
        <rect x={20} y={300} width={8} height={3} rx={1.5} fill="#f2ead6" transform="rotate(70 20 300)" />
      </g>

      {/* Bank-Schatten */}
      <rect x={x + 14} y={y + 18} width={w} height={benchH + 14} rx={10} fill="#000" opacity={0.35} />

      {/* Rückenlehne (oben) */}
      <rect x={x - 4} y={y - 36} width={w + 8} height={13} rx={4} fill="url(#wood)" stroke="#4f3219" strokeWidth={1.2} />
      <rect x={x - 4} y={y - 19} width={w + 8} height={11} rx={4} fill="url(#wood)" stroke="#4f3219" strokeWidth={1.2} />

      {/* Sitzlatten */}
      {SLATS.map((i) => {
        const sy = y + i * (slat + gap);
        return (
          <g key={i}>
            <rect x={x} y={sy} width={w} height={slat} rx={5} fill="url(#wood)" stroke="#4f3219" strokeWidth={1.2} />
            {/* Maserung */}
            <path
              d={`M${x + 12} ${sy + 9 + (i % 2) * 4} C${x + 80} ${sy + 4} ${x + 140} ${sy + 16} ${x + w - 20} ${sy + 8}`}
              stroke="#5e3d22"
              strokeWidth={1}
              fill="none"
              opacity={0.45}
            />
            <path
              d={`M${x + 30} ${sy + 20} C${x + 100} ${sy + 24} ${x + 170} ${sy + 15} ${x + w - 40} ${sy + 21}`}
              stroke="#5e3d22"
              strokeWidth={0.8}
              fill="none"
              opacity={0.35}
            />
            <ellipse cx={x + 60 + i * 31} cy={sy + 15} rx={4} ry={2} fill="#8a5a2c" opacity={0.4} />
            {/* Verwitterte Kante */}
            <rect x={x} y={sy} width={w} height={4} rx={2} fill="#b98a5d" opacity={0.35} />
            {/* Schrauben */}
            <circle cx={x + 14} cy={sy + 15} r={2} fill="#3b3b3b" />
            <circle cx={x + w - 14} cy={sy + 15} r={2} fill="#3b3b3b" />
          </g>
        );
      })}

      {/* Graffiti auf der Bank */}
      <Tag x={x + w / 2} y={y - 24} rot={-1} text="STRASSENKÖNIGE" fill="#fff" stroke="#14151a" size={11} opacity={0.8} />
      <Tag x={x + w - 60} y={y + 23} rot={-4} text="K1NG" fill="#f4c430" stroke="#14151a" size={16} opacity={0.8} />
      <Tag x={x + 70} y={y + 167} rot={3} text="♠ PIK ♠" fill="#ff4fa3" stroke="#14151a" size={13} opacity={0.7} />
      <rect x={x + w - 92} y={y + 116} width={22} height={14} rx={2} fill="#f4f1e8" transform={`rotate(12 ${x + w - 81} ${y + 123})`} opacity={0.9} />
      <circle cx={x + w - 81} cy={y + 123} r={4} fill="#e63946" opacity={0.85} />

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
      {/* Glut-Seite liegt im Aschenbecher, Filter zeigt nach außen */}
      <Joint x={x + 74} y={y + 15.5} rot={162} smoke />
      <Smoke x={x + 42} y={y + 24} />
      {/* Feuerzeug (rechts unten auf der Bank) */}
      <g transform={`translate(${x + w - 46} ${y + 176}) rotate(-24)`}>
        <rect x={-8} y={-17} width={16} height={34} rx={4} fill="#e63946" />
        <rect x={-8} y={-17} width={6} height={34} rx={3} fill="#fff" opacity={0.25} />
        <rect x={-6} y={-24} width={12} height={8} rx={2} fill="#b8bcc2" />
        <circle cx={-1} cy={-20} r={2.6} fill="#6c7178" />
      </g>

      {/* Dosen */}
      <Can x={30} y={250} color="#2b2b2b" />
      <Can x={x + w - 20} y={y + 196} color="#c9a227" />

      {/* Laternenlicht + Nacht-Vignette */}
      <rect width="400" height="820" fill="url(#lamp)" style={{ mixBlendMode: 'screen' }} />
      <rect width="400" height="820" fill="url(#night)" />
    </svg>
  );
}

/** Mittelpunkt der Bank in Prozent (für Positionierung der Tischmitte). */
export const BENCH_CENTER = {
  xPct: ((BENCH.x + BENCH.w / 2) / 400) * 100,
  yPct: ((BENCH.y + (SLATS.length * (BENCH.slat + BENCH.gap)) / 2) / 820) * 100,
};
