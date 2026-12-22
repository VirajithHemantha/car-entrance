import type { ProgrammeIcon } from './config';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function GoldIcon({ name, size = 30 }: { name: ProgrammeIcon | 'calendar' | 'pin' | 'note' | 'home' | 'list' | 'mail'; size?: number }) {
  const p = { width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true };
  switch (name) {
    case 'lantern':
      return (
        <svg {...p}>
          <path {...S} d="M16 3v3M12 6h8l1.5 3h-11zM11 9h10v14a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3zM9.5 26h13" />
          <path {...S} d="M16 13c-1.6 2-1.6 4 0 6 1.6-2 1.6-4 0-6z" />
        </svg>
      );
    case 'rings':
      return (
        <svg {...p}>
          <circle {...S} cx="12" cy="19" r="7" />
          <circle {...S} cx="20" cy="19" r="7" />
          <path {...S} d="M18 5l2 3 2-3M20 8v3" />
        </svg>
      );
    case 'glasses':
      return (
        <svg {...p}>
          <path {...S} d="M8 5h7l-.6 6a3 3 0 0 1-5.8 0zM11.5 14v11M8.5 25h6M17 5h7l-.6 6a3 3 0 0 1-5.8 0zM20.5 14v11M17.5 25h6" />
          <path {...S} d="M15 4l2-2" />
        </svg>
      );
    case 'camera':
      return (
        <svg {...p}>
          <path {...S} d="M5 11h5l2-3h8l2 3h5v13H5z" />
          <circle {...S} cx="16" cy="17" r="4.5" />
          <circle cx="24" cy="14" r=".9" fill="currentColor" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...p}>
          <path {...S} d="M20 5a10 10 0 1 0 7 15A8.5 8.5 0 0 1 20 5z" />
          <path {...S} d="M8 6l.7 1.6L10.3 8l-1.6.7L8 10.3l-.7-1.6L5.7 8l1.6-.4zM25 25l.5 1 1 .5-1 .5-.5 1-.5-1-1-.5 1-.5z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg {...p}>
          <rect {...S} x="5" y="7" width="22" height="20" rx="2.5" />
          <path {...S} d="M5 13h22M11 4v5M21 4v5" />
          <path {...S} d="M16 23.5s-4.5-2.7-4.5-5.4a2.3 2.3 0 0 1 4.5-.8 2.3 2.3 0 0 1 4.5.8c0 2.7-4.5 5.4-4.5 5.4z" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...p}>
          <path {...S} d="M16 28s9-8.2 9-15a9 9 0 0 0-18 0c0 6.8 9 15 9 15z" />
          <circle {...S} cx="16" cy="13" r="3.2" />
        </svg>
      );
    case 'home':
      return (
        <svg {...p}>
          <path {...S} d="M5 15 16 6l11 9M8 13v13h6v-7h4v7h6V13" />
        </svg>
      );
    case 'list':
      return (
        <svg {...p}>
          <rect {...S} x="7" y="5" width="18" height="22" rx="2" />
          <path {...S} d="M11 11h10M11 16h10M11 21h6" />
        </svg>
      );
    case 'mail':
      return (
        <svg {...p}>
          <rect {...S} x="4" y="8" width="24" height="17" rx="2" />
          <path {...S} d="m4.5 9 11.5 9 11.5-9M4.5 24.5l9-8M27.5 24.5l-9-8" />
        </svg>
      );
    case 'note':
      return (
        <svg {...p}>
          <path {...S} d="M12 23V7l13-3v16" />
          <circle {...S} cx="9" cy="23" r="3" />
          <circle {...S} cx="22" cy="20" r="3" />
        </svg>
      );
  }
}

/** Interlaced monogram inside a laurel ring. */
export function Monogram({ a, b, size = 150 }: { a: string; b: string; size?: number }) {
  // laurel leaves along the lower arc, both sides
  const leaves = Array.from({ length: 18 }, (_, i) => i);
  return (
    <svg className="monogram" width={size} height={size} viewBox="0 0 200 200" aria-label={`${a} and ${b}`}>
      <defs>
        <linearGradient id="mg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a5820" />
          <stop offset=".35" stopColor="#e9cf8e" />
          <stop offset=".55" stopColor="#b48a45" />
          <stop offset=".8" stopColor="#f1dda6" />
          <stop offset="1" stopColor="#8a6526" />
        </linearGradient>
        <radialGradient id="mg-wine" cx=".5" cy=".38" r=".7">
          <stop offset="0" stopColor="#a8304d" />
          <stop offset=".6" stopColor="#7a1730" />
          <stop offset="1" stopColor="#4f0c1d" />
        </radialGradient>
      </defs>
      {/* laurel wreath */}
      {leaves.map((i) => {
        const side = i < 9 ? -1 : 1;
        const k = i % 9;
        const deg = side < 0 ? 100 + k * 17 : 80 - k * 17;
        const ang = (deg * Math.PI) / 180;
        const x = 100 + Math.cos(ang) * 86;
        const y = 100 + Math.sin(ang) * 86;
        const rot = deg + (side < 0 ? 55 : -55);
        return <ellipse key={i} cx={x} cy={y} rx="9" ry="3.4" fill="url(#mg-gold)" transform={`rotate(${rot} ${x} ${y})`} />;
      })}
      {/* medallion */}
      <circle cx="100" cy="100" r="72" fill="url(#mg-wine)" stroke="url(#mg-gold)" strokeWidth="3" />
      <circle cx="100" cy="100" r="65" fill="none" stroke="url(#mg-gold)" strokeWidth="0.8" />
      <circle cx="100" cy="100" r="62" fill="none" stroke="url(#mg-gold)" strokeWidth="0.4" strokeDasharray="1.5 3" />
      {/* little crown of hearts on top */}
      <path d="M100 22c-3-5-10-3-9 2 1 4 9 9 9 9s8-5 9-9c1-5-6-7-9-2z" fill="url(#mg-gold)" />
      {/* letters */}
      <text x="70" y="116" textAnchor="middle" fontFamily="'Cinzel', serif" fontWeight="500" fontSize="50" fill="url(#mg-gold)">
        {a}
      </text>
      <text x="100" y="112" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="34" fill="#f1dda6">
        &amp;
      </text>
      <text x="130" y="116" textAnchor="middle" fontFamily="'Cinzel', serif" fontWeight="500" fontSize="50" fill="url(#mg-gold)">
        {b}
      </text>
      <path d="M72 132h56" stroke="url(#mg-gold)" strokeWidth="0.8" />
      <circle cx="100" cy="132" r="2" fill="url(#mg-gold)" />
    </svg>
  );
}
