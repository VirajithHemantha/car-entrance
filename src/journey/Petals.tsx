import { useMemo } from 'react';

const SPRITES = [0, 1, 3, 4, 5, 6, 7].map((n) => `/journey/petal-${n}.png`);

/** Gently falling petals across the screen (pure CSS animation). */
export function Petals({ count = 14, burst = false }: { count?: number; burst?: boolean }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin((i + 1) * 99.13 * (n + 1)) * 43758.5453;
          return x - Math.floor(x);
        };
        return {
          src: SPRITES[i % SPRITES.length],
          left: r(1) * 100,
          size: 12 + r(2) * 16,
          dur: burst ? 3 + r(3) * 2.5 : 10 + r(3) * 9,
          delay: burst ? r(4) * 0.6 : -r(4) * 18,
          drift: (r(5) - 0.5) * 160,
          spin: 180 + r(6) * 540,
        };
      }),
    [count, burst],
  );
  return (
    <div className={`petals ${burst ? 'burst' : ''}`} aria-hidden>
      {items.map((p, i) => (
        <img
          key={i}
          src={p.src}
          alt=""
          style={{
            left: `${p.left}%`,
            width: p.size,
            animationDuration: `${p.dur}s`,
            animationDelay: `${p.delay}s`,
            ['--drift' as string]: `${p.drift}px`,
            ['--spin' as string]: `${p.spin}deg`,
          }}
        />
      ))}
    </div>
  );
}
