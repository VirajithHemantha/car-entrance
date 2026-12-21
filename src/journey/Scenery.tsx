import type { CSSProperties } from 'react';
import { WEDDING } from './config';
import { GoldIcon } from './Icons';
import { PLATES, OVERLAP, plateIndex, type WorldModel } from './world';

/** Programme stops: [plate, yf] along the road, bottom → top. */
export const PROGRAMME_STOPS: [string, number][] = [
  ['curve', 0.75],
  ['curve', 0.3],
  ['roadway', 0.85],
  ['roadway', 0.5],
  ['roadway', 0.15],
];

/** Where a programme marker sits: on the open side of the road. */
export function programmeSpot(m: WorldModel, k: number) {
  const [id, yf] = PROGRAMME_STOPS[k];
  const i = plateIndex(id);
  const y = m.tops[i] + yf * m.heights[i];
  const road = m.pointAt(m.pAtY(y));
  const right = road.x < m.W * 0.5;
  return { y, right };
}

export function Scenery({ m, eagerPlates = 2 }: { m: WorldModel; eagerPlates?: number }) {
  const { W, tops, heights, lefts, pw } = m;
  const box = (id: string, yf: number, xf: number, wf: number, hf: number): CSSProperties => {
    const i = plateIndex(id);
    return {
    left: lefts[i] + xf * pw,
    top: tops[i] + yf * heights[i],
    width: wf * pw,
    height: hf * heights[i],
  };
  };
  const ov = OVERLAP * W;

  return (
    <>
      <div className="sky" style={{ height: tops[PLATES.length - 1] + W * 0.4 }}>
        <div className="sky-sun" />
      </div>

      {PLATES.map((p, i) => (
        <img
          key={p.id}
          className="plate"
          src={p.src}
          alt=""
          draggable={false}
          loading={i < eagerPlates ? 'eager' : 'lazy'}
          decoding="async"
          style={{
            top: tops[i],
            left: lefts[i],
            width: pw,
            height: heights[i],
            zIndex: i + 1,
            ...(i > 0 && {
              WebkitMaskImage: `linear-gradient(to bottom, #000 calc(100% - ${ov}px), transparent)`,
              maskImage: `linear-gradient(to bottom, #000 calc(100% - ${ov}px), transparent)`,
            }),
            ...(i === PLATES.length - 1 && {
              WebkitMaskImage: `linear-gradient(to bottom, transparent, #000 ${W * 0.25}px, #000 calc(100% - ${ov}px), transparent)`,
              maskImage: `linear-gradient(to bottom, transparent, #000 ${W * 0.25}px, #000 calc(100% - ${ov}px), transparent)`,
            }),
          }}
        />
      ))}

      <div className="fx-layer">
        {/* Mist where one plate meets the next */}
        {PLATES.slice(1).map((p, i) => (
          <div key={p.id} className="seam-mist" style={{ top: tops[i] + ov / 2 - W * 0.45, height: W * 0.9 }}>
            <i />
            <i />
            <i />
          </div>
        ))}

        {/* ---------- The Beginning: golden gates ---------- */}
        <div className="gates" style={box('gate', 0.075, 0.27, 0.46, 0.215)} data-gates>
          <GateLeaf side="l" />
          <GateLeaf side="r" />
        </div>
        <div className="lamp-glow" style={box('gate', 0.02, 0.06, 0.24, 0.12)} />
        <div className="lamp-glow" style={box('gate', 0.02, 0.68, 0.24, 0.12)} />

        {/* ---------- Garden of Love: moving tree shadows ---------- */}
        <div className="leaf-shadows" style={box('bloom', 0.1, 0, 1, 0.5)} />
        <div className="leaf-shadows b" style={box('bloom', 0.55, 0, 1, 0.4)} />

        {/* ---------- Save the Date: clouds, mist, light ---------- */}
        <div className="sunrays" style={box('tea', 0, 0.3, 0.7, 0.4)} />
        <div className="clouds" style={box('tea', 0.0, 0.2, 1, 0.25)}>
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="monument" style={{ ...box('tea', 0.56, 0.71, 0.22, 0), height: W * 0.3 }} data-monument>
          <Monument />
        </div>

        {/* ---------- The Waterfall of Forever ---------- */}
        <div className="falls" style={box('bridge', 0.45, 0.78, 0.2, 0.08)} />
        <div className="falls-mist" style={box('bridge', 0.47, 0.74, 0.26, 0.08)} />
        <div className="water-sheen" style={box('bridge', 0.42, 0.0, 0.25, 0.1)} />
        <div className="falls" style={box('falls', 0.06, 0.68, 0.32, 0.34)} />
        <div className="falls-mist" style={box('falls', 0.3, 0.6, 0.4, 0.1)} />
        <div className="water-sheen" style={box('falls', 0.28, 0.66, 0.34, 0.16)} />
        <div className="rainbow" style={{ ...box('falls', 0.02, 0.5, 0.55, 0), height: W * 0.4 }} />
        {([
          ['falls', 0.36, 0.84],
          ['falls', 0.42, 0.93],
          ['bridge', 0.46, 0.1],
        ] as const).map(([id, y, x], k) => (
          <div key={k} className="ripples" style={{ ...box(id, y, x - 0.06, 0.12, 0), height: pw * 0.12, animationDelay: `${k * 1.3}s` }}>
            <i />
            <i />
          </div>
        ))}
        {([
          ['falls', 0.4, 0.82, 0.05],
          ['falls', 0.45, 0.94, 0.045],
          ['bridge', 0.47, 0.05, 0.05],
        ] as const).map(([id, y, x, sz], k) => (
          <div key={k} className="lily" style={{ ...box(id, y, x - sz / 2, sz, 0), height: sz * pw, animationDelay: `${-k * 1.7}s` }}>
            <Lily />
          </div>
        ))}

        {/* ---------- The Bridge of Promises ---------- */}
        {WEDDING.programme.map((item, k) => {
          const s = programmeSpot(m, k);
          return (
            <div
              key={item.title}
              className={`stop ${s.right ? 'right' : 'left'}`}
              style={{ top: s.y - W * 0.13, left: s.right ? W * 0.51 : W * 0.03, width: W * 0.46 }}
              data-stop={k}
            >
              <span className="stop-icon">
                <GoldIcon name={item.icon} size={30} />
              </span>
              <span className="stop-time">{item.time}</span>
              <span className="stop-title">{item.title}</span>
            </div>
          );
        })}

        {/* ---------- The Royal Garden ---------- */}
        <div className="fountain" style={{ ...box('garden', 0.39, 0.01, 0.22, 0), height: pw * 0.22 }} />
        <div className="leaf-shadows" style={box('roadway', 0.2, 0, 1, 0.5)} />

        {/* ---------- The Grand Arrival ---------- */}
        <div className="fountain big" style={{ ...box('hotel', 0.27, 0.34, 0.24, 0), height: pw * 0.24 }} />
        <img className="welcome-flowers" src="/journey/garland-1.png" alt="" loading="lazy" style={{ ...box('hotel', 0.245, 0.55, 0.4, 0), height: 'auto' }} />
        <div className="porch-glow" style={box('hotel', 0.06, 0.45, 0.55, 0.2)} />
      </div>
    </>
  );
}

function GateLeaf({ side }: { side: 'l' | 'r' }) {
  const bars = [14, 26, 38, 50, 62, 74, 86];
  return (
    <div className={`gate-leaf ${side}`}>
      <svg viewBox="0 0 100 120" preserveAspectRatio="none" width="100%" height="100%">
        <defs>
          <linearGradient id={`gl-${side}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#7d5c2a" />
            <stop offset=".3" stopColor="#f1dda6" />
            <stop offset=".55" stopColor="#c5a46d" />
            <stop offset=".8" stopColor="#f7e8bd" />
            <stop offset="1" stopColor="#8a6a34" />
          </linearGradient>
        </defs>
        <g fill="none" stroke={`url(#gl-${side})`} strokeLinecap="round">
          <rect x="3" y="14" width="94" height="103" strokeWidth="4" />
          <path d="M3 14 Q50 -6 97 14" strokeWidth="3.5" />
          <path d="M3 44h94M3 96h94" strokeWidth="2.5" />
          {bars.map((x) => (
            <path key={x} d={`M${x} 8 V117`} strokeWidth="2.2" />
          ))}
          {bars.map((x) => (
            <path key={'t' + x} d={`M${x - 3} 10 l3 -6 l3 6`} strokeWidth="1.6" />
          ))}
          {[20, 50, 80].map((x) => (
            <g key={'c' + x}>
              <circle cx={x} cy="70" r="11" strokeWidth="2" />
              <path d={`M${x - 11} 70 q11 -16 22 0 q-11 16 -22 0`} strokeWidth="1.4" />
            </g>
          ))}
          <path d="M8 30 q12 -10 24 0 t24 0 t24 0 t16 0" strokeWidth="1.6" />
        </g>
      </svg>
    </div>
  );
}

function Monument() {
  return (
    <svg viewBox="0 0 120 120" width="100%" height="100%">
      <defs>
        <radialGradient id="stone" cx=".4" cy=".35" r=".8">
          <stop offset="0" stopColor="#f4eee2" />
          <stop offset=".6" stopColor="#d9d0bf" />
          <stop offset="1" stopColor="#a99d88" />
        </radialGradient>
        <linearGradient id="mon-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d6b34" />
          <stop offset=".45" stopColor="#f3e2b4" />
          <stop offset="1" stopColor="#a8854a" />
        </linearGradient>
      </defs>
      <ellipse cx="66" cy="70" rx="50" ry="44" fill="rgba(20,30,10,.35)" filter="blur(4px)" />
      <polygon points="35,8 85,8 112,35 112,85 85,112 35,112 8,85 8,35" fill="url(#stone)" stroke="#9c917c" strokeWidth="1.2" />
      <polygon points="40,18 80,18 102,40 102,80 80,102 40,102 18,80 18,40" fill="none" stroke="url(#mon-gold)" strokeWidth="2.2" />
      <circle cx="60" cy="60" r="31" fill="#efe7d6" stroke="url(#mon-gold)" strokeWidth="1.4" />
      <text x="60" y="52" textAnchor="middle" fontFamily="'Cinzel', serif" fontSize="7.5" letterSpacing="1.5" fill="#8d6b34">
        SAVE THE DATE
      </text>
      <text x="60" y="74" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="20" fill="url(#mon-gold)">
        {WEDDING.monogram[0]} &amp; {WEDDING.monogram[1]}
      </text>
    </svg>
  );
}

function Lily() {
  const petals = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 60 60" width="100%" height="100%">
      <path d="M30 4a26 26 0 1 0 24 16L30 30z" fill="#2f6b3c" opacity=".9" />
      <path d="M30 4a26 26 0 1 0 24 16" fill="none" stroke="#4f8a4f" strokeWidth="1" />
      {petals.map((a) => (
        <ellipse key={a} cx="30" cy="22" rx="4.5" ry="10" fill="#f6d3dc" stroke="#e7a9b8" strokeWidth=".6" transform={`rotate(${a + 22} 30 30)`} />
      ))}
      {petals.map((a) => (
        <ellipse key={'i' + a} cx="30" cy="25" rx="3" ry="6.5" fill="#fbe8ec" transform={`rotate(${a} 30 30)`} />
      ))}
      <circle cx="30" cy="30" r="3.2" fill="#f1c75b" />
    </svg>
  );
}
