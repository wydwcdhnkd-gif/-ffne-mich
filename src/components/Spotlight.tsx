import { CSSProperties, RefObject, useLayoutEffect, useRef, useState } from 'react';

/**
 * Lichtkegel von der Tischmitte auf den Spieler, der dran ist.
 * Die Szene ist rundherum leicht abgedunkelt, der aktive Spieler steht im Licht.
 * Koordinaten werden live aus dem DOM gemessen (Avatar des aktiven Spielers).
 */
export function Spotlight({ phoneRef, targetSelector, centerYPct }: { phoneRef: RefObject<HTMLDivElement>; targetSelector: string | null; centerYPct: number }) {
  const [geo, setGeo] = useState<{ w: number; h: number; tx: number; ty: number } | null>(null);
  const lastAng = useRef(0);

  useLayoutEffect(() => {
    const phone = phoneRef.current;
    if (!phone) return;
    const measure = () => {
      const pr = phone.getBoundingClientRect();
      const el = targetSelector ? phone.querySelector(targetSelector) : null;
      if (!el) return setGeo((g) => (g ? { ...g, tx: -1, ty: -1 } : null));
      const r = el.getBoundingClientRect();
      setGeo({ w: pr.width, h: pr.height, tx: r.left + r.width / 2 - pr.left, ty: r.top + r.height / 2 - pr.top });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(phone);
    return () => ro.disconnect();
  }, [phoneRef, targetSelector]);

  if (!geo) return null;
  const on = geo.tx >= 0;
  const cx = geo.w / 2;
  const cy = (geo.h * centerYPct) / 100;
  const dx = geo.tx - cx;
  const dy = geo.ty - cy;
  const len = Math.hypot(dx, dy);
  // Winkel „entwickeln“, damit der Kegel immer den kurzen Weg dreht
  const raw = (Math.atan2(dy, dx) * 180) / Math.PI;
  const ang = on ? lastAng.current + ((((raw - lastAng.current + 540) % 360) + 360) % 360) - 180 : lastAng.current;
  lastAng.current = ang;
  const spread = 52; // halbe Breite des Kegels am Ende

  return (
    <svg className={`spot ${on ? 'spot--on' : ''}`} width={geo.w} height={geo.h} aria-hidden>
      <defs>
        <radialGradient id="spot-hole">
          <stop offset="0.55" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="spot-mask">
          <rect width={geo.w} height={geo.h} fill="#fff" />
          <circle className="spot__hole" r={70} style={{ cx: on ? geo.tx : cx, cy: on ? geo.ty : cy } as CSSProperties} fill="url(#spot-hole)" />
          <circle r={62} cx={cx} cy={cy} fill="url(#spot-hole)" />
        </mask>
        <linearGradient id="spot-beam" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff6c8" stopOpacity={0.75} />
          <stop offset="0.75" stopColor="#ffe9a0" stopOpacity={0.32} />
          <stop offset="1" stopColor="#ffe9a0" stopOpacity={0.05} />
        </linearGradient>
        <radialGradient id="spot-glow">
          <stop offset="0" stopColor="#fff3b0" stopOpacity={0.7} />
          <stop offset="1" stopColor="#fff3b0" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect className="spot__dim" width={geo.w} height={geo.h} fill="#0b1406" mask="url(#spot-mask)" />
      {on && (
        <g className="spot__beam" style={{ transform: `translate(${cx}px, ${cy}px) rotate(${ang}deg)` }}>
          <g className="spot__ray" style={{ transform: `scaleX(${(len + 20) / 100})` }}>
            <polygon points={`0,-9 100,${-spread} 100,${spread} 0,9`} fill="url(#spot-beam)" />
          </g>
          <g className="spot__ray" style={{ transform: `translateX(${len}px)` }}>
            <circle r={78} fill="url(#spot-glow)" />
          </g>
        </g>
      )}
      <circle cx={cx} cy={cy} r={8} className="spot__lamp" />
    </svg>
  );
}
