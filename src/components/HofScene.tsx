/**
 * Hintergrund: Hinterhof-/Keller-Spot von oben. Oben eine Backstein-Kellerwand
 * mit Kellerfenster und Rohren, darunter dunkles Kopfsteinpflaster. Über der
 * Bank hängt eine warme Glühbirne. Daneben Lautsprecher, Getränkekiste, Dosen.
 * Auf der Bank: Aschenbecher mit Joints (Glut im Aschenbecher) und Feuerzeug.
 * Bewusst kaum Schrift, damit Bank, Karten und Avatare im Vordergrund stehen.
 */
const SLATS = [0, 1, 2, 3, 4, 5];
const BENCH = { x: 62, y: 282, w: 276, slat: 30, gap: 6 };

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

export function HofScene() {
  const { x, y, w, slat, gap } = BENCH;
  const benchH = SLATS.length * (slat + gap) - gap;
  return (
    <svg className="scene" viewBox="0 0 400 820" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <pattern id="bricks" width="48" height="24" patternUnits="userSpaceOnUse">
          <rect width="48" height="24" fill="#3b2a24" />
          <rect x="1" y="1" width="46" height="10" rx="1.5" fill="#6e3f30" />
          <rect x="-23" y="13" width="46" height="10" rx="1.5" fill="#653a2c" />
          <rect x="25" y="13" width="46" height="10" rx="1.5" fill="#734332" />
          <rect x="8" y="3" width="14" height="2" fill="#86513d" opacity="0.5" />
          <rect x="30" y="16" width="10" height="2" fill="#4f2e23" opacity="0.5" />
        </pattern>
        <pattern id="cobbles" width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#23252a" />
          <rect x="2" y="2" width="15" height="14" rx="5" fill="#3a3d43" />
          <rect x="19" y="2" width="15" height="14" rx="5" fill="#34373d" />
          <rect x="-7" y="20" width="15" height="14" rx="5" fill="#363940" />
          <rect x="10" y="20" width="15" height="14" rx="5" fill="#3d4047" />
          <rect x="27" y="20" width="15" height="14" rx="5" fill="#33363c" />
          <rect x="4" y="3" width="8" height="3" rx="1.5" fill="#4a4e55" opacity="0.6" />
          <rect x="12" y="21" width="8" height="3" rx="1.5" fill="#4a4e55" opacity="0.6" />
        </pattern>
        <radialGradient id="lamp" cx="0.5" cy="0.47" r="0.6">
          <stop offset="0" stopColor="#ffd27a" stopOpacity={0.5} />
          <stop offset="0.4" stopColor="#ffb44d" stopOpacity={0.2} />
          <stop offset="1" stopColor="#ffb44d" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="night" cx="0.5" cy="0.47" r="0.72">
          <stop offset="0.42" stopColor="#07060a" stopOpacity={0} />
          <stop offset="1" stopColor="#07060a" stopOpacity={0.62} />
        </radialGradient>
        <linearGradient id="wallshade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <stop offset="1" stopColor="#000" stopOpacity={0.05} />
        </linearGradient>
        <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9a6a42" />
          <stop offset="1" stopColor="#7b5131" />
        </linearGradient>
      </defs>

      {/* Boden: dunkles Kopfsteinpflaster */}
      <rect width="400" height="820" fill="url(#cobbles)" />

      {/* Kellerwand oben mit Sockel */}
      <rect x="0" y="0" width="400" height="182" fill="url(#bricks)" />
      <rect x="0" y="0" width="400" height="182" fill="url(#wallshade)" />
      <rect x="0" y="178" width="400" height="12" fill="#4a4d52" />
      <rect x="0" y="190" width="400" height="6" fill="#000" opacity={0.35} />

      {/* Kellerfenster mit Gitter */}
      <g transform="translate(70 108)">
        <rect x={-34} y={-22} width={68} height={44} rx={3} fill="#1a1c22" stroke="#55585e" strokeWidth={4} />
        <rect x={-30} y={-18} width={60} height={36} fill="#24324a" opacity={0.85} />
        {[-18, -6, 6, 18].map((d) => (
          <rect key={d} x={d - 1.5} y={-20} width={3} height={40} fill="#55585e" />
        ))}
        <path d="M-30 -18 L-8 -18 L-30 4 Z" fill="#fff" opacity={0.08} />
      </g>

      {/* Rohre an der Wand */}
      <g>
        <rect x={0} y={150} width={400} height={9} fill="#6b7077" />
        <rect x={0} y={150} width={400} height={3} fill="#9aa0a8" opacity={0.6} />
        {[120, 260, 360].map((px) => (
          <rect key={px} x={px} y={147} width={8} height={15} rx={2} fill="#4a4e55" />
        ))}
        <rect x={340} y={0} width={10} height={150} fill="#5d6269" />
        <rect x={340} y={0} width={3} height={150} fill="#8b9098" opacity={0.6} />
      </g>

      {/* Sicherungskasten / Stromzähler */}
      <g transform="translate(270 92)">
        <rect x={-22} y={-26} width={44} height={50} rx={4} fill="#8c9096" />
        <rect x={-18} y={-22} width={36} height={42} rx={3} fill="#b4b8bd" />
        <rect x={-10} y={-14} width={20} height={10} rx={2} fill="#1f2a1f" />
        <circle cx={0} cy={8} r={5} fill="#d6dade" stroke="#666" />
      </g>

      {/* Hängelampe: Kabel + Birne über der Bank */}
      <g>
        <path d="M200 0 C200 60 206 110 200 168" stroke="#141414" strokeWidth={2} fill="none" />
        <rect x={194} y={166} width={12} height={10} rx={2} fill="#2b2b2b" />
        <circle cx={200} cy={184} r={10} fill="#ffe7a3" className="lamp-bulb" />
        <circle cx={200} cy={184} r={22} fill="#ffd27a" opacity={0.22} />
      </g>

      {/* Alter Lautsprecher (links unten) */}
      <g transform="translate(42 560) rotate(-6)">
        <rect x={-30} y={-38} width={60} height={76} rx={6} fill="#17181b" />
        <rect x={-26} y={-34} width={52} height={68} rx={4} fill="#25272c" />
        <circle cx={0} cy={-14} r={10} fill="#0e0f11" stroke="#555" strokeWidth={2} />
        <circle cx={0} cy={14} r={15} fill="#0e0f11" stroke="#555" strokeWidth={2} />
        <circle cx={0} cy={14} r={5} fill="#3c3f45" />
        <circle cx={0} cy={-14} r={3} fill="#3c3f45" />
        <circle cx={20} cy={-30} r={2} fill="#43d9ad" className="led" />
      </g>

      {/* Getränkekiste (rechts unten) */}
      <g transform="translate(362 560) rotate(8)">
        <rect x={-30} y={-40} width={60} height={80} rx={5} fill="#1d5c3f" />
        <rect x={-26} y={-36} width={52} height={72} rx={3} fill="#14422d" />
        {[-24, -6, 12].map((cy) =>
          [-14, 0, 14].map((cx) => (
            <g key={`${cx}${cy}`}>
              <circle cx={cx} cy={cy + 6} r={6.5} fill="#5a3a18" />
              <circle cx={cx} cy={cy + 6} r={3.5} fill="#c9a227" />
            </g>
          )),
        )}
      </g>

      {/* Ein paar Kippen am Boden */}
      <g opacity={0.8}>
        <rect x={150} y={640} width={9} height={3} rx={1.5} fill="#f2ead6" transform="rotate(25 150 640)" />
        <rect x={262} y={230} width={8} height={3} rx={1.5} fill="#d9b48a" transform="rotate(-40 262 230)" />
        <rect x={24} y={330} width={8} height={3} rx={1.5} fill="#f2ead6" transform="rotate(70 24 330)" />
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
      {/* Zwei gedrehte auf Vorrat */}
      <Joint x={x + 24} y={y + 176} rot={-12} />
      <Joint x={x + 30} y={y + 186} rot={-4} />
      {/* Feuerzeug (rechts unten auf der Bank) */}
      <g transform={`translate(${x + w - 46} ${y + 176}) rotate(-24)`}>
        <rect x={-8} y={-17} width={16} height={34} rx={4} fill="#e63946" />
        <rect x={-8} y={-17} width={6} height={34} rx={3} fill="#fff" opacity={0.25} />
        <rect x={-6} y={-24} width={12} height={8} rx={2} fill="#b8bcc2" />
        <circle cx={-1} cy={-20} r={2.6} fill="#6c7178" />
      </g>

      {/* Dosen */}
      <Can x={30} y={268} color="#2b2b2b" />
      <Can x={x + w - 46} y={y + 30} color="#d1495b" />
      <Can x={x + w - 20} y={y + 196} color="#c9a227" />

      {/* Lampenlicht + Vignette */}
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
