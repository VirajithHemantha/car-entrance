import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { WEDDING, readGuestName } from './config';
import { buildWorld, type WorldModel } from './world';
import { Scenery, programmeSpot } from './Scenery';
import { GoldIcon } from './Icons';
import { Petals } from './Petals';
import { Rsvp } from './Rsvp';
import { Finale } from './Finale';
import { addToCalendar, useCountdown } from './util';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, ScrollToPlugin);

/** The car's resting height on screen (fraction of viewport height). */
const CAR_Y = 0.68;
const CAR_W = 0.28;
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
/** Scroll pixels per pixel of road. */
const SCROLL_PER_PX = 1.5;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function useViewport() {
  const read = () => ({ W: Math.min(window.innerWidth, 520), vh: window.innerHeight });
  const [size, setSize] = useState(read);
  useEffect(() => {
    let t = 0;
    const on = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        const n = read();
        // ignore mobile URL-bar height jitter
        setSize((o) => (o.W !== n.W || Math.abs(o.vh - n.vh) > 140 ? n : o));
      }, 180);
    };
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

export default function Journey() {
  const { W, vh } = useViewport();
  const m = useMemo<WorldModel>(() => buildWorld(W, vh), [W, vh]);
  const guest = useMemo(readGuestName, []);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const marks = useRef({ date: 0, prog: 0, venue: 1 });

  const trackH = Math.round(m.length * SCROLL_PER_PX + vh);
  const scrollForP = useCallback((p: number) => p * (trackH - vh), [trackH, vh]);

  /* ------------------------------------------------------------------ */
  /* Scroll timeline: car on the road, camera follows, chapters reveal  */
  /* ------------------------------------------------------------------ */
  useLayoutEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const rm = reducedMotion();
    const ctx = gsap.context(() => {
      const world = q('.world')[0];
      const probe = q('.car-probe')[0];
      const car = q('.car')[0];
      const carBody = q('.car-body')[0];
      const miniCar = q('.mini-car')[0] as unknown as SVGGElement;
      const miniPath = q('.mini-road')[0] as unknown as SVGPathElement;
      const miniLen = miniPath.getTotalLength();
      let stillTimer = 0;

      // Petals thrown to both sides of the road as the car drives
      const trail = q('.car-trail')[0] as HTMLElement;
      const PETAL_SRC = [0, 1, 3, 4, 5, 6, 7].map((n) => `/journey/petal-${n}.png`);
      let lastX = 0, lastY = 0, lastSpawn = 0, side = 1;
      const spray = (x: number, y: number, r: number) => {
        if (rm || !trail || trail.childElementCount > 70) return;
        const a = (r * Math.PI) / 180;
        const bx = -Math.sin(a), by = Math.cos(a); // towards the back of the car
        const px = Math.cos(a), py = Math.sin(a);  // to the car's right
        const carLen = W * CAR_W * (1448 / 641);
        for (let k = 0; k < 2; k++) {
          side = -side;
          const img = document.createElement('img');
          img.src = PETAL_SRC[(Math.random() * PETAL_SRC.length) | 0];
          img.alt = '';
          const size = 10 + Math.random() * 12;
          img.style.width = `${size}px`;
          trail.appendChild(img);
          const back = carLen * (0.2 + Math.random() * 0.2);
          const sx = x + bx * back + px * side * W * CAR_W * 0.35;
          const sy = y + by * back + py * side * W * CAR_W * 0.35;
          const fling = W * (0.12 + Math.random() * 0.16);
          const drift = carLen * (0.1 + Math.random() * 0.5);
          const ex = sx + px * side * fling + bx * drift;
          const ey = sy + py * side * fling + by * drift;
          const dur = 1.4 + Math.random() * 1.1;
          gsap.set(img, { x: sx - size / 2, y: sy - size / 2, scale: 0.4, rotation: Math.random() * 360, autoAlpha: 0 });
          gsap.timeline({ onComplete: () => img.remove() })
            .to(img, { autoAlpha: 1, scale: 1.25, duration: 0.18, ease: 'power1.out' }, 0)
            .to(img, { x: ex - size / 2, duration: dur, ease: 'power2.out' }, 0)
            .to(img, { y: ey - size / 2, duration: dur, ease: 'power2.out' }, 0)
            .to(img, { scale: 0.8, rotation: `+=${(Math.random() - 0.5) * 720}`, duration: dur, ease: 'power1.out' }, 0)
            .to(img, { autoAlpha: 0, duration: 0.7, ease: 'power1.in' }, dur * 0.75);
        }
      };

      const pGarden = [m.pAt(0, 0.1), m.pAt(1, 0.3)];
      const pDate = [m.pAt(2, 0.98), m.pAt(2, 0.2)];
      const pCount = [m.pAt(3, 0.85), m.pAt(4, 0.3)];
      const pCard = [m.pAt(7, 0.95), m.pAt(7, 0.2)];
      const pArrive = m.pAt(8, 0.6);
      const pProg = m.pAtY(programmeSpot(m, 0).y + vh * 0.42);
      marks.current = { date: (pDate[0] + pDate[1]) / 2, prog: pProg + 0.01, venue: 1 };
      if (import.meta.env.DEV) Object.assign(window, { __jr: { pGarden, pDate, pCount, pCard, pArrive, pProg } });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: track.current, start: 'top top', end: 'bottom bottom', scrub: rm ? true : 1.1 },
      });

      tl.to(probe, {
        duration: 1,
        motionPath: { path: m.d, autoRotate: 90 },
        onUpdate() {
          const p = this.progress();
          const x = gsap.getProperty(probe, 'x') as number;
          const y = gsap.getProperty(probe, 'y') as number;
          const r = gsap.getProperty(probe, 'rotation') as number;
          gsap.set(car, { x, y });
          const now = performance.now();
          if (Math.hypot(x - lastX, y - lastY) > 6 && now - lastSpawn > 55) {
            spray(x, y, r);
            lastSpawn = now;
          }
          lastX = x; lastY = y;
          gsap.set(carBody, { rotation: r });
          gsap.set(world, { y: vh * (CAR_Y + 0.07 * smooth(0.93, 1, p)) - y });
          const pt = miniPath.getPointAtLength(miniLen * (1 - p));
          miniCar.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
          el.classList.toggle('past-gate', p > pGarden[0] - 0.004);
          el.classList.toggle('arrived', p > 0.995);
          car.classList.add('moving');
          clearTimeout(stillTimer);
          stillTimer = window.setTimeout(() => car.classList.remove('moving'), 220);
        },
      }, 0);

      const F = 0.016;
      const blurIn = rm ? {} : { filter: 'blur(10px)' };
      const chapter = (sel: string, a: number, b: number | null) => {
        const box = q(sel)[0];
        if (!box) return;
        const parts = box.querySelectorAll('[data-r]');
        tl.fromTo(box, { autoAlpha: 0 }, { autoAlpha: 1, duration: F * 0.5 }, a);
        tl.fromTo(parts, { autoAlpha: 0, y: 26, ...blurIn }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: F, stagger: F * 0.35 }, a);
        if (b !== null) tl.to(box, { autoAlpha: 0, y: -24, duration: F }, b - F);
      };

      // Chapter One — The Garden of Love
      chapter('.ch-garden', pGarden[0], pGarden[1]);
      tl.fromTo(q('.butterflies'), { autoAlpha: 0 }, { autoAlpha: 1, duration: F }, pGarden[0]);
      tl.to(q('.butterflies'), { autoAlpha: 0, duration: F }, 0.975);
      // Rainbows only at two spots: over the tea hills (left) and the waterfall (right)
      const rainbowAt = (sel: string, a: number, b: number) => {
        tl.fromTo(q(sel), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 0.6, scale: 1, duration: F * 2 }, a);
        tl.to(q(sel), { autoAlpha: 0, duration: F * 2 }, b);
      };
      tl.set(q('.rainbows'), { autoAlpha: 1 }, 0);
      rainbowAt('.rb.l', m.pAt(2, 0.95), m.pAt(2, 0.15));
      rainbowAt('.rb.r', m.pAt(4, 0.95), m.pAt(4, 0.15));

      // Chapter Two — Save the Date
      chapter('.ch-date', pDate[0], pDate[1]);
      tl.fromTo(q('[data-monument]'), { autoAlpha: 0, scale: 0.6, rotation: -20 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: F * 2 }, pDate[0] - F * 2);
      q('.digit-col').forEach((col, k) => {
        tl.fromTo(col, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: F * 1.2, ease: 'power3.out' }, pDate[0] + F * 0.6 + k * F * 0.25);
      });

      // Chapter Three — The Waterfall of Forever
      chapter('.ch-count', pCount[0], pCount[1]);
      q('.dove').forEach((d, k) => {
        const span = pCount[1] - pCount[0];
        const a = pCount[0] + span * (0.05 + k * 0.22);
        tl.fromTo(d, { x: -W * 0.45, y: vh * (0.5 - k * 0.12), autoAlpha: 1 }, { x: W * 1.25, y: vh * (0.08 + k * 0.06), duration: span * 0.55 }, a);
      });

      // Chapter Four — The Bridge of Promises
      q('[data-stop]').forEach((s, k) => {
        const spot = programmeSpot(m, k);
        const a = m.pAtY(spot.y + vh * 0.5);
        tl.fromTo(s, { autoAlpha: 0, y: 30, scale: 0.9, ...blurIn }, { autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: F * 1.4 }, a);
        tl.fromTo(s.querySelector('.stop-icon'), { rotation: -90, scale: 0.3 }, { rotation: 0, scale: 1, duration: F * 1.4, ease: 'back.out(2)' }, a);
      });

      // Chapter Five — The Royal Garden
      chapter('.ch-card', pCard[0], pCard[1]);
      tl.fromTo(q('.guest-card'), { scale: 0.82, rotationX: 50, y: 60 }, { scale: 1, rotationX: 0, y: 0, duration: F * 2, ease: 'power2.out' }, pCard[0]);

      // Chapter Six — The Grand Arrival
      chapter('.ch-arrive', pArrive, null);
      tl.fromTo(q('.gold-dust'), { autoAlpha: 0 }, { autoAlpha: 1, duration: F * 2 }, pArrive);

      // Leaving the journey: the stage settles behind the reception garden
      ScrollTrigger.create({
        trigger: q('.after')[0],
        start: 'top bottom',
        end: 'top top',
        scrub: true,
        animation: gsap.fromTo(q('.stage-dim'), { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none' }),
      });

      tl.progress(0.0001).progress(0);
    }, el);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [m, vh, W]);

  /* ------------------------------------------------------------------ */
  /* Opening                                                             */
  /* ------------------------------------------------------------------ */
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    document.documentElement.classList.add('locked');
  }, []);

  const fadeMusic = useCallback((to: number, dur = 2.5) => {
    if (!audio.current) {
      audio.current = new Audio(WEDDING.music);
      audio.current.loop = true;
      audio.current.volume = 0;
    }
    const a = audio.current;
    if (to > 0) a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    gsap.to(a, {
      volume: to,
      duration: dur,
      onComplete: () => {
        if (to === 0) {
          a.pause();
          setPlaying(false);
        }
      },
    });
  }, []);

  const begin = () => {
    if (started) return;
    setStarted(true);
    fadeMusic(0.4, 4);
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const rm = reducedMotion();
    const tl = gsap.timeline();
    tl.to(q('.opening'), { autoAlpha: 0, duration: rm ? 0.2 : 1.2, ease: 'power2.inOut' })
      .to(q('.gate-leaf.l'), { rotationY: -108, duration: rm ? 0.2 : 2.6, ease: 'power2.inOut' }, rm ? 0 : 0.3)
      .to(q('.gate-leaf.r'), { rotationY: 108, duration: rm ? 0.2 : 2.6, ease: 'power2.inOut' }, '<')
      .add(() => {
        document.documentElement.classList.remove('locked');
        el.classList.add('started');
        ScrollTrigger.refresh();
        // ease the car forward through the open gates
        gsap.to(window, { scrollTo: scrollForP(m.pAt(0, 0.3)), duration: rm ? 0 : 3.2, ease: 'power1.inOut' });
      }, rm ? 0.3 : 2.4);
  };

  const go = (target: 'home' | 'date' | 'prog' | 'venue' | 'rsvp') => {
    const y =
      target === 'rsvp'
        ? window.scrollY + root.current!.querySelector('.rsvp-head')!.getBoundingClientRect().top - 24
        : target === 'home'
          ? 0
          : scrollForP(marks.current[target]);
    const dist = Math.abs(window.scrollY - y);
    gsap.to(window, { overwrite: true, scrollTo: y, duration: reducedMotion() ? 0 : Math.min(4, Math.max(1.2, dist / 2600)), ease: 'power2.inOut' });
  };

  const count = useCountdown(WEDDING.date);
  const { day, month, year } = WEDDING.dateParts;
  const digits = (day + month + year).split('');
  const ceremonyTime = new Date(WEDDING.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Colombo' }).replace(':', '.');

  return (
    <div className="jr" ref={root} style={{ ['--W' as string]: `${W}px`, ['--vh' as string]: `${vh}px` }}>
      <div className="stage" aria-hidden={false}>
        <div className="world" style={{ height: m.height }}>
          <Scenery m={m} />
          <div className="car-probe" />
          <div className="car-trail" aria-hidden />
          <div className="car" style={{ width: W * CAR_W, height: W * CAR_W * (1448 / 641), marginLeft: (-W * CAR_W) / 2, marginTop: (-W * CAR_W * (1448 / 641)) / 2 }}>
            <div className="car-body">
              <img src="/journey/wedding-car-2.png" alt={`${WEDDING.groom} and ${WEDDING.bride} in their wedding car`} draggable={false} />
              
            </div>
          </div>
        </div>

        {/* Screen-space atmosphere */}
        <div className="rainbows" aria-hidden>
          <i className="rb l" />
          <i className="rb r" />
        </div>
        <div className="butterflies" aria-hidden>
          <img className="bfly a" src="/journey/champagne-swallowtail.webp" alt="" />
          <img className="bfly b" src="/journey/blush-butterfly.webp" alt="" />
          <img className="bfly c" src="/journey/blush-butterfly.webp" alt="" />
          <img className="bfly d" src="/journey/champagne-swallowtail.webp" alt="" />
          <img className="bfly e" src="/journey/champagne-swallowtail.webp" alt="" />
          <img className="bfly f" src="/journey/blush-butterfly.webp" alt="" />
          <img className="bfly g" src="/journey/blush-butterfly.webp" alt="" />
          <img className="bfly h" src="/journey/champagne-swallowtail.webp" alt="" />
        </div>
        <div className="doves" aria-hidden>
          <img className="dove" src="/journey/ivory-dove.webp" alt="" />
          <img className="dove" src="/journey/gliding-dove.webp" alt="" />
          <img className="dove" src="/journey/ivory-dove.webp" alt="" />
        </div>
        <div className="gold-dust" aria-hidden>
          {Array.from({ length: 26 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 0.73) % 9}s`, animationDuration: `${7 + (i % 5)}s` }} />
          ))}
        </div>

        <div className="scroll-cue" aria-hidden>
          <span>Scroll to begin the journey</span>
          <i />
        </div>

        {/* Chapter One */}
        <section className="chapter ch-garden veil-top" aria-label="Invitation">
          <p data-r className="kicker">{WEDDING.title}</p>
          <p data-r className="small-caps">{WEDDING.invitationLine}</p>
          <h2 data-r className="script couple-names big">
            {WEDDING.groom}
            <span className="amp-line">&amp;</span>
            {WEDDING.bride}
          </h2>
          <p data-r className="lede">{WEDDING.message}</p>
        </section>

        {/* Chapter Two */}
        <section className="chapter ch-date veil-top" aria-label="Save the date">
          <p data-r className="kicker">Save the Date</p>
          <div data-r className="plaque date-plaque"><div className="date-roll" aria-label={`${day}.${month}.${year}`}>
            {digits.map((d, k) => (
              <span key={k} className="digit-wrap">
                <span className="digit-col" data-d={d}>
                  <span>{d}</span>
                </span>
                {(k === 1 || k === 3) && <span className="dot">·</span>}
              </span>
            ))}
          </div></div>
          <p data-r className="lede">{WEDDING.dateText}</p>
          <div data-r className="ring-divider" aria-hidden><i /><GoldIcon name="rings" size={30} /><i /></div>
          <button data-r className="cal-btn" onClick={addToCalendar} aria-label="Add to calendar">
            <GoldIcon name="calendar" size={26} />
            <span>Add to Calendar</span>
          </button>
        </section>

        {/* Chapter Three */}
        <section className="chapter ch-count veil-top" aria-label="Countdown">
          <p data-r className="kicker">Until Forever</p>
          <div data-r className="flourish-line" aria-hidden><i /><span>❦</span><i /></div>
          <div data-r className="count">
            {([
              ['days', count.d],
              ['hours', count.h],
              ['minutes', count.m],
              ['seconds', count.s],
            ] as const).map(([label, v], k) => (
              <div key={label} className="count-unit">
                {k > 0 && <span className="count-sep" />}
                <span className="count-num gold-text">{String(v).padStart(2, '0')}</span>
                <span className="count-label">{label}</span>
              </div>
            ))}
          </div>
          <div className="details">
            {([
              ['calendar', 'The Date', `${day} ${MONTHS[Number(month) - 1]} ${year}`],
              ['rings', 'The Ceremony', ceremonyTime],
              ['pin', 'The Venue', WEDDING.venue.name],
            ] as const).map(([icon, label, value]) => (
              <div data-r key={label} className="plaque detail">
                <span className="detail-icon"><GoldIcon name={icon} size={24} /></span>
                <span className="detail-label">{label}</span>
                <span className="detail-value">{value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Chapter Five */}
        <section className="chapter ch-card" aria-label="Your invitation">
          <div className="guest-card" data-r>
            <span className="corner tl" />
            <span className="corner tr" />
            <span className="corner bl" />
            <span className="corner br" />
            <p className="kicker">With love, we invite</p>
            <p className="guest-name script gold-text">{guest}</p>
            <img className="card-flourish" src="/journey/flourish.png" alt="" />
            <p className="card-text">{WEDDING.guestMessage}</p>
            <p className="card-sign">
              {WEDDING.groom} &amp; {WEDDING.bride}
            </p>
          </div>
        </section>

        {/* Chapter Six */}
        <section className="chapter ch-arrive veil-top" aria-label="Venue">
          <p data-r className="kicker">We have arrived</p>
          <h2 data-r className="venue-name gold-text">{WEDDING.venue.name}</h2>
          <p data-r className="small-caps">{WEDDING.venue.detail}</p>
          <p data-r className="lede">
            {WEDDING.dateText}, {year} · {WEDDING.timeText}
          </p>
          <a data-r className="cal-btn" href={WEDDING.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
            <GoldIcon name="pin" size={24} />
            <span>Get Directions</span>
          </a>
        </section>

        <div className="stage-dim" />
      </div>

      <div className="track" ref={track} style={{ height: trackH }} />

      <div className="after">
        <Rsvp guest={guest === WEDDING.guestFallback ? '' : guest} />
        <Finale />
        <footer className="site-footer">
          <p>
            Want a beautiful wedding website like this? Create yours with{' '}
            <a target="_blank" rel="noreferrer" href="https://wa.me/94707819074">invitemint</a>
          </p>
        </footer>
      </div>

      {started && <Petals count={reducedMotion() ? 0 : 14} />}

      {/* Navigation */}
      <nav className="nav" aria-label="Journey">
        {(
          [
            ['home', 'Home', 'home'],
            ['date', 'Date', 'calendar'],
            ['prog', 'Programme', 'list'],
            ['venue', 'Venue', 'pin'],
            ['rsvp', 'RSVP', 'mail'],
          ] as const
        ).map(([k, label, icon]) => (
          <button key={k} onClick={() => go(k)}>
            <GoldIcon name={icon} size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <svg className="progress-road" viewBox="0 0 20 200" aria-hidden>
        <path className="mini-road" d="M10 2 C 18 30, 2 50, 10 80 S 18 130, 8 160 S 6 190, 10 198" />
        <g className="mini-car">
          <rect x="-3" y="-5" width="6" height="10" rx="2.6" />
          <rect className="mini-seat" x="-2" y="-1.5" width="4" height="3" rx="1" />
        </g>
      </svg>
      <button className={`music ${playing ? 'on' : ''}`} onClick={() => fadeMusic(playing ? 0 : 0.4, 1)} aria-label={playing ? 'Pause music' : 'Play music'}>
        <i />
        <i />
        <i />
        <i />
      </button>

      {/* The Beginning */}
      <div className="opening">
        <div className="opening-top">
          <p className="open-tag">Wedding Invitation</p>
          <h1 className="open-names script">
            <span>{WEDDING.groom}</span>
            <span className="open-amp">&amp;</span>
            <span>{WEDDING.bride}</span>
          </h1>
        </div>
        <button type="button" className="begin" onClick={begin}>
          Begin Our Journey
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

