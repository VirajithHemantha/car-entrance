import type { ProgrammeIcon } from './config';

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function GoldIcon({ name, size = 30 }: { name: ProgrammeIcon | 'calendar' | 'pin' | 'note'; size?: number }) {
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
  const leaves = Array.from({ length: 14 }, (_, i) => i);
  return (
    <svg className="monogram" width={size} height={size} viewBox="0 0 200 200" aria-label={`${a} and ${b}`}>
      <defs>
        <linearGradient id="mg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8d6b34" />
          <stop offset=".35" stopColor="#f3e2b4" />
          <stop offset=".55" stopColor="#c5a46d" />
          <stop offset=".8" stopColor="#f6e9c6" />
          <stop offset="1" stopColor="#9c7a40" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="84" fill="none" stroke="url(#mg-gold)" strokeWidth="1" />
      <circle cx="100" cy="100" r="78" fill="none" stroke="url(#mg-gold)" strokeWidth=".5" opacity=".7" />
      {leaves.map((i) => {
        const side = i < 7 ? -1 : 1;
        const k = i % 7;
        const ang = (side < 0 ? 200 - k * 17 : -20 + k * 17) * (Math.PI / 180);
        const x = 100 + Math.cos(ang) * 92;
        const y = 100 + Math.sin(ang) * 92;
        const rot = (ang * 180) / Math.PI + (side < 0 ? -60 : 60);
        return <ellipse key={i} cx={x} cy={y} rx="7" ry="2.6" fill="url(#mg-gold)" transform={`rotate(${rot} ${x} ${y})`} opacity=".9" />;
      })}
      <text x="78" y="118" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="70" fill="url(#mg-gold)">
        {a}
      </text>
      <text x="100" y="108" textAnchor="middle" fontFamily="'Cormorant Garamond', serif" fontStyle="italic" fontSize="26" fill="url(#mg-gold)">
        &amp;
      </text>
      <text x="124" y="140" textAnchor="middle" fontFamily="'Pinyon Script', cursive" fontSize="70" fill="url(#mg-gold)">
        {b}
      </text>
    </svg>
  );
}
