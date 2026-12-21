import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { WEDDING } from './config';
import { Monogram } from './Icons';
import { Petals } from './Petals';

export function Finale() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap
        .timeline({ scrollTrigger: { trigger: ref.current, start: 'top 60%', once: true } })
        .from('.finale-couple', { autoAlpha: 0, scale: 0.85, duration: 1.6, ease: 'power3.out' })
        .from('.finale-line', { autoAlpha: 0, y: 20, duration: 1.4, ease: 'power3.out' }, 0.6)
        .from('.finale .monogram', { autoAlpha: 0, scale: 0.6, rotation: -30, duration: 1.4, ease: 'power3.out' }, 1.6);
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section className="finale" ref={ref} aria-label="Until we meet">
      <img className="finale-bg" src="/journey/scene-hotel.webp" alt="" loading="lazy" />
      <div className="finale-sun" />
      <div className="finale-inner">
        <div className="finale-couple">
          <img src="/journey/garden-portrait.webp" alt={`${WEDDING.groom} and ${WEDDING.bride}`} loading="lazy" />
        </div>
        <p className="finale-line script">{WEDDING.closingLine}</p>
        <Monogram a={WEDDING.monogram[0]} b={WEDDING.monogram[1]} size={110} />
      </div>
      <Petals count={10} />
    </section>
  );
}
