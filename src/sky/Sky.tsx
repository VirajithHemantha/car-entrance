import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { CalendarDays, Clock, Heart, House, MapPin, Mail, Sparkles, Wine, Gem, X } from 'lucide-react';
import { SKY, calendarUrl, readGuest } from './config';
import { sendRsvp } from '../utils/rsvp';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

/** Track length in viewport heights: how long the whole journey scrolls. */
const TRACK_VH = 1500;

/** Where each scene lives on the scroll timeline (progress 0–1). */
const AT = {
  open: [0, 0.1],
  guest: [0.12, 0.23],
  bride: [0.25, 0.32],
  groom: [0.33, 0.4],
  date: [0.42, 0.52],
  prog: [0.53, 0.745],
  venue: [0.86, 0.935],
  final: [0.945, 1],
} as const;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function videoTimeAt(p: number): number {
  const m = SKY.videoMap;
  for (let i = 1; i < m.length; i++) {
    if (p <= m[i][0]) {
      const [p0, t0] = m[i - 1];
      const [p1, t1] = m[i];
      return t0 + ((p - p0) / (p1 - p0 || 1)) * (t1 - t0);
    }
  }
  return m[m.length - 1][1];
}

const ICONS = { sparkles: Sparkles, rings: Gem, glass: Wine, heart: Heart } as const;

function Ornament({ className = '' }: { className?: string }) {
  return (
    <svg className={`ornament ${className}`} viewBox="0 0 240 24" aria-hidden>
      <path d="M2 12h86M152 12h86" stroke="currentColor" strokeWidth="0.8" />
      <path d="M96 12c8-10 16-10 24 0c8 10 16 10 24 0c-8-10-16-10-24 0c-8 10-16 10-24 0Z" fill="none" stroke="currentColor" strokeWidth="1" />
      <circle cx="120" cy="12" r="2.4" fill="currentColor" />
      <circle cx="90" cy="12" r="1.4" fill="currentColor" />
      <circle cx="150" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

function Monogram({ size = 92 }: { size?: number }) {
  return (
    <div className="monogram" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="0.4" strokeDasharray="1 3" />
      </svg>
      <span>
        {SKY.monogram[0]}
        <i>&amp;</i>
        {SKY.monogram[1]}
      </span>
    </div>
  );
}

export default function Sky() {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const progress = useRef(0);
  const guest = useMemo(readGuest, []);
  const [rm] = useState(reducedMotion);
  const [loaded, setLoaded] = useState(false);
  const [pct, setPct] = useState(0);
  const [videoOk, setVideoOk] = useState(true);
  const [opened, setOpened] = useState(rm);
  const [rsvpOpen, setRsvpOpen] = useState(false);

  /* ---------------- Loading: fetch the whole video so seeking never stalls ---------------- */
  useEffect(() => {
    if (rm) return;
    let url = '';
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      if (!ok) setVideoOk(false);
      setPct(100);
      setTimeout(() => setLoaded(true), 350);
    };
    const giveUp = window.setTimeout(() => finish(false), 25000);
    (async () => {
      try {
        const res = await fetch(SKY.media.video);
        if (!res.ok || !res.body) throw new Error('video');
        const total = Number(res.headers.get('content-length')) || 0;
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let got = 0;
        for (;;) {
          const { done: end, value } = await reader.read();
          if (end) break;
          chunks.push(value);
          got += value.length;
          if (total) setPct(Math.min(99, Math.round((got / total) * 100)));
        }
        url = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: 'video/mp4' }));
        const v = video.current!;
        v.src = url;
        v.load();
        await new Promise<void>((ok, bad) => {
          v.addEventListener('loadeddata', () => ok(), { once: true });
          v.addEventListener('error', () => bad(), { once: true });
        });
        clearTimeout(giveUp);
        finish(true);
      } catch {
        clearTimeout(giveUp);
        finish(false);
      }
    })();
    return () => {
      clearTimeout(giveUp);
      if (url) URL.revokeObjectURL(url);
    };
  }, [rm]);

  /* ---------------- Opening: the clouds part to reveal the ring ---------------- */
  useLayoutEffect(() => {
    if (rm) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    document.documentElement.classList.add('sky-locked');
  }, [rm]);

  useEffect(() => {
    if (!loaded || rm) return;
    const q = gsap.utils.selector(root);
    const tl = gsap.timeline();
    tl.to(q('.loader'), { autoAlpha: 0, duration: 0.9, ease: 'power2.inOut' })
      .fromTo(q('.curtain .monogram'), { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 1.3, ease: 'power3.out' }, 0.4)
      .to(q('.curtain .monogram'), { autoAlpha: 0, scale: 1.15, filter: 'blur(6px)', duration: 0.9, ease: 'power2.in' }, 2)
      .to(q('.cloud-half.l'), { xPercent: -78, duration: 3.4, ease: 'power2.inOut' }, 2.3)
      .to(q('.cloud-half.r'), { xPercent: 78, duration: 3.4, ease: 'power2.inOut' }, 2.3)
      .to(q('.cloud-half'), { autoAlpha: 0, duration: 1.6, ease: 'power1.in' }, 4.1)
      .to(q('.curtain-veil'), { autoAlpha: 0, duration: 2.6, ease: 'power2.inOut' }, 2.4)
      .fromTo(q('.s-open [data-r]'), { autoAlpha: 0, y: 24, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.5, stagger: 0.28, ease: 'power3.out' }, 4.2)
      .fromTo(q('.s-open .name-letter'), { autoAlpha: 0, y: 18, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.9, stagger: 0.05, ease: 'power2.out' }, 4.6)
      .add(() => {
        q('.curtain')[0]?.remove();
        document.documentElement.classList.remove('sky-locked');
        setOpened(true);
        ScrollTrigger.refresh();
      });
    return () => {
      tl.kill();
    };
  }, [loaded, rm]);

  /* ---------------- Scroll timeline: video scrub + scenes ---------------- */
  useLayoutEffect(() => {
    if (rm) return;
    const el = root.current!;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(el);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: track.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.8,
          onUpdate: (st) => {
            progress.current = st.progress;
            el.classList.toggle('at-end', st.progress > AT.final[0] - 0.01);
          },
        },
      });
      tl.set({}, {}, 1); // timeline spans exactly 0–1

      const E = 0.018; // enter / exit length
      const scene = (sel: string, a: number, b: number | null) => {
        const box = q(sel)[0];
        if (!box) return;
        const parts = box.querySelectorAll('[data-r]');
        tl.set(box, { autoAlpha: 1 }, a);
        tl.fromTo(parts, { autoAlpha: 0, y: 34, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: E, stagger: E * 0.3 }, a);
        tl.fromTo(box.querySelector('.glow'), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: E * 1.5 }, a);
        if (b !== null) {
          tl.to(parts, { autoAlpha: 0, y: -40, filter: 'blur(8px)', duration: E, stagger: E * 0.15 }, b - E * 1.4);
          tl.to(box.querySelector('.glow'), { autoAlpha: 0, duration: E }, b - E);
          tl.set(box, { autoAlpha: 0 }, b);
        }
      };

      // Opening is revealed by the curtain timeline; here it only leaves.
      const open = q('.s-open')[0];
      tl.to(open.querySelectorAll('[data-r], .names'), { autoAlpha: 0, y: -40, filter: 'blur(8px)', duration: E, stagger: E * 0.15 }, AT.open[1] - E * 1.4);
      tl.to(q('.s-open .glow'), { autoAlpha: 0, duration: E }, AT.open[1] - E);
      tl.to(q('.scroll-cue'), { autoAlpha: 0, duration: E }, 0.02);

      scene('.s-guest', ...AT.guest);
      tl.fromTo(q('.s-guest .light'), { autoAlpha: 0, scaleX: 0.2 }, { autoAlpha: 1, scaleX: 1, duration: E * 2 }, AT.guest[0]);
      scene('.s-bride', ...AT.bride);
      scene('.s-groom', ...AT.groom);
      scene('.s-date', ...AT.date);
      tl.fromTo(q('.s-date .day'), { scale: 0.86, letterSpacing: '0.2em' }, { scale: 1, letterSpacing: '0.02em', duration: E * 2.2, ease: 'power2.out' }, AT.date[0]);

      // Programme: one moment at a time, joined by a travelling light
      const [pa, pb] = AT.prog;
      tl.set(q('.s-prog'), { autoAlpha: 1 }, pa);
      tl.fromTo(q('.s-prog .prog-head'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: E }, pa);
      tl.to(q('.s-prog .prog-head'), { autoAlpha: 0, y: -20, duration: E }, pb - E);
      tl.fromTo(q('.s-prog .glow'), { autoAlpha: 0 }, { autoAlpha: 1, duration: E }, pa);
      tl.to(q('.s-prog .glow'), { autoAlpha: 0, duration: E }, pb - E);
      tl.fromTo(q('.trail-fill'), { scaleX: 0 }, { scaleX: 1, duration: pb - pa - E }, pa);
      tl.fromTo(q('.trail-spark'), { left: '0%' }, { left: '100%', duration: pb - pa - E }, pa);
      tl.fromTo(q('.trail'), { autoAlpha: 0 }, { autoAlpha: 1, duration: E }, pa);
      tl.to(q('.trail'), { autoAlpha: 0, duration: E }, pb - E);
      const evs = q('.event');
      const span = (pb - pa - E) / evs.length;
      evs.forEach((ev, k) => {
        const a = pa + E * 0.5 + k * span;
        const parts = ev.querySelectorAll('[data-r]');
        tl.set(ev, { autoAlpha: 1 }, a);
        tl.fromTo(parts, { autoAlpha: 0, y: 30, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: E * 0.6, stagger: E * 0.12 }, a);
        tl.fromTo(ev.querySelector('.ev-icon'), { rotation: -60, scale: 0.4 }, { rotation: 0, scale: 1, duration: E, ease: 'back.out(2)' }, a);
        tl.to(parts, { autoAlpha: 0, y: -34, filter: 'blur(8px)', duration: E * 0.5 }, a + span - E * 0.55);
        tl.set(ev, { autoAlpha: 0 }, a + span);
        tl.to(q(`.trail-dot:nth-child(${k + 1})`), { backgroundColor: '#F5D28A', boxShadow: '0 0 14px 4px rgba(245,210,138,.8)', duration: E * 0.4 }, a);
      });

      scene('.s-venue', ...AT.venue);
      tl.fromTo(q('.s-venue .venue-name .vl'), { autoAlpha: 0, y: 26, rotationX: -70 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: E * 0.8, stagger: E * 0.06 }, AT.venue[0] + E * 0.6);
      scene('.s-final', AT.final[0], null);

      // Foreground cloud wisps drift past while we are in the sky, thin out as we descend
      tl.fromTo(q('.wisp.a'), { xPercent: -30 }, { xPercent: 30, duration: 1 }, 0);
      tl.fromTo(q('.wisp.b'), { xPercent: 25 }, { xPercent: -35, duration: 1 }, 0);
      tl.to(q('.wisp'), { autoAlpha: 0, duration: 0.17 }, 0.53);
      // Gentle cloud veils between scenes
      [AT.guest[1], AT.groom[1], AT.date[1], AT.prog[1]].forEach((b) => {
        tl.fromTo(q('.veil-pass'), { autoAlpha: 0, xPercent: -40 }, { autoAlpha: 0.32, xPercent: 0, duration: E }, b - E);
        tl.to(q('.veil-pass'), { autoAlpha: 0, xPercent: 40, duration: E }, b);
      });
      // Fallback stills (used when the video can't play) cross-fade from sky to venue
      tl.fromTo(q('.still.venue'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.24 }, 0.55);
    }, el);
    return () => ctx.revert();
  }, [rm]);

  /* Seek the video towards the scroll position, smoothly, one frame at a time */
  useEffect(() => {
    if (rm || !videoOk) return;
    let raf = 0;
    let cur = 0;
    const tick = () => {
      const v = video.current;
      if (v && v.readyState >= 2) {
        const target = videoTimeAt(progress.current);
        cur += (target - cur) * 0.14;
        if (Math.abs(target - cur) < 0.002) cur = target;
        if (!v.seeking && Math.abs(v.currentTime - cur) > 0.012) v.currentTime = Math.min(cur, (v.duration || 10) - 0.05);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rm, videoOk]);

  const go = useCallback(
    (p: number | 'end') => {
      if (rm) {
        const id = p === 'end' ? 's-final' : '';
        if (id) document.querySelector(`.${id}`)?.scrollIntoView({ behavior: 'auto' });
        return;
      }
      const t = track.current!;
      const max = t.offsetHeight - window.innerHeight;
      const y = t.offsetTop + max * (p === 'end' ? 1 : p);
      const dist = Math.abs(window.scrollY - y);
      gsap.to(window, { overwrite: true, scrollTo: y, duration: Math.min(5, Math.max(1.2, dist / 3000)), ease: 'power2.inOut' });
    },
    [rm],
  );

  const mid = (r: readonly [number, number]) => r[0] + (r[1] - r[0]) * 0.45;
  const nav = [
    ['Home', House, 0],
    ['Couple', Heart, mid(AT.bride)],
    ['Date', CalendarDays, mid(AT.date)],
    ['Programme', Clock, AT.prog[0] + 0.03],
    ['Venue', MapPin, mid(AT.venue)],
    ['RSVP', Mail, 'end'],
  ] as const;

  const venueLetters = SKY.venue.name.split(' ');

  return (
    <div ref={root} className={`sky ${rm ? 'rm' : ''} ${opened ? 'opened' : ''}`}>
      {/* The fixed cinematic stage */}
      <div className="stage" aria-hidden>
        <img className="backdrop" src={SKY.media.start} alt="" />
        <img className="backdrop venue still" src={SKY.media.venue} alt="" />
        <div className="frame">
          {videoOk && !rm ? (
            <video ref={video} className="film" muted playsInline preload="auto" poster={SKY.media.start} />
          ) : (
            <>
              <img className="film" src={SKY.media.start} alt="" />
              <img className="film still venue" src={SKY.media.venue} alt="" />
            </>
          )}
        </div>
        <img className="wisp a" src={SKY.media.clouds} alt="" />
        <img className="wisp b" src={SKY.media.clouds} alt="" />
        <img className="veil-pass" src={SKY.media.clouds} alt="" />
        <div className="shade" />
        <div className="motes">
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.73) % 9}s`, animationDuration: `${9 + (i % 5) * 2}s` }} />
          ))}
        </div>
        <div className="petals">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 23 + 7) % 100}%`, animationDelay: `${(i * 1.1) % 8}s`, animationDuration: `${8 + (i % 4) * 2.5}s` }} />
          ))}
        </div>
      </div>

      {/* Scenes */}
      <main className="scenes">
        <section className="scene s-open" aria-label="Invitation">
          <div className="glow" />
          <p data-r className="kicker">Together with our families</p>
          <h1 className="names script" aria-label={`${SKY.bride.name} and ${SKY.groom.name}`}>
            {[...SKY.bride.name].map((c, i) => <span key={`b${i}`} className="name-letter">{c}</span>)}
            <span className="name-letter amp"> &amp; </span>
            {[...SKY.groom.name].map((c, i) => <span key={`g${i}`} className="name-letter">{c}</span>)}
          </h1>
          <p data-r className="lede">Invite you to celebrate our wedding</p>
          <div className="scroll-cue" data-r>
            <span>Scroll</span>
            <i />
          </div>
        </section>

        <section className="scene s-guest" aria-label="Your invitation">
          <div className="glow" />
          <div className="light" />
          <p data-r className="kicker">Dear</p>
          <h2 data-r className="guest-name script">{guest},</h2>
          <Ornament className="mx-auto" />
          <p data-r className="body">
            With hearts full of love and happiness, we warmly invite you to join us as we begin our beautiful journey together.
          </p>
        </section>

        {(['bride', 'groom'] as const).map((who) => {
          const pp = SKY[who];
          return (
            <section key={who} className={`scene s-${who}`} aria-label={`The ${who}`}>
              <div className="glow" />
              <p data-r className="kicker">{who === 'bride' ? 'Two Hearts, One Journey' : '\u00a0'}</p>
              {pp.photo && (
                <div data-r className="oval">
                  <img src={pp.photo} alt={pp.fullName} />
                </div>
              )}
              <p data-r className="role">The {who === 'bride' ? 'Bride' : 'Groom'}</p>
              <h2 data-r className="full-name">{pp.fullName}</h2>
              <Ornament />
              <p data-r className="of">Beloved {who === 'bride' ? 'daughter' : 'son'} of</p>
              <p data-r className="parents">{pp.parents}</p>
            </section>
          );
        })}

        <section className="scene s-date" aria-label="Wedding date">
          <div className="glow" />
          <p data-r className="kicker">Save the Date</p>
          <p data-r className="weekday">{SKY.date.weekday}</p>
          <p data-r className="day">{SKY.date.day}</p>
          <p data-r className="month">
            {SKY.date.month} <span>{SKY.date.year}</span>
          </p>
          <a data-r className="link-btn" href={calendarUrl()} target="_blank" rel="noopener noreferrer">
            <CalendarDays size={16} strokeWidth={1.4} /> Add to Calendar
          </a>
        </section>

        <section className="scene s-prog" aria-label="Wedding programme">
          <div className="glow" />
          <p className="kicker prog-head">Moments of Our Celebration</p>
          <div className="events">
            {SKY.programme.map((e) => {
              const Icon = ICONS[e.icon];
              return (
                <div key={e.title} className="event">
                  <div data-r className="ev-icon">
                    <Icon size={26} strokeWidth={1.2} />
                  </div>
                  <p data-r className="ev-time">
                    {e.time}
                    <span>{e.ampm}</span>
                  </p>
                  <p data-r className="ev-title">{e.title}</p>
                </div>
              );
            })}
          </div>
          <div className="trail" aria-hidden>
            <div className="trail-fill" />
            <div className="trail-dots">
              {SKY.programme.map((e) => <i key={e.title} className="trail-dot" />)}
            </div>
            <div className="trail-spark" />
          </div>
        </section>

        <section className="scene s-venue" aria-label="Venue">
          <div className="glow" />
          <p data-r className="kicker">Where Our Forever Begins</p>
          <h2 className="venue-name">
            {venueLetters.map((w, i) => (
              <span key={i} className="vl">
                {w}
                {i < venueLetters.length - 1 ? '\u00a0' : ''}
              </span>
            ))}
          </h2>
          <p data-r className="address">{SKY.venue.address}</p>
          <p data-r className="when">
            {SKY.date.weekday}, {Number(SKY.date.day)} {SKY.date.month} {SKY.date.year} · {SKY.timeText}
          </p>
          <a data-r className="link-btn" href={SKY.venue.mapsUrl} target="_blank" rel="noopener noreferrer">
            <MapPin size={16} strokeWidth={1.4} /> Get Directions
          </a>
        </section>

        <section className="scene s-final" aria-label="With love">
          <div className="glow" />
          <p data-r className="kicker">Your presence is our greatest gift</p>
          <p data-r className="body">We look forward to celebrating this beautiful beginning with you.</p>
          <p data-r className="with-love">With Love,</p>
          <p data-r className="names script small">
            {SKY.bride.name} <span className="amp">&amp;</span> {SKY.groom.name}
          </p>
          <button data-r type="button" className="rsvp-btn" onClick={() => setRsvpOpen(true)}>
            <Mail size={17} strokeWidth={1.4} /> RSVP
          </button>
          <p data-r className="credit">
            Want a beautiful wedding website like this? Create yours with{' '}
            <a target="_blank" rel="noreferrer" href="https://wa.me/94707819074">invitemint</a>
          </p>
        </section>
      </main>

      {!rm && <div className="track" ref={track} style={{ height: `${TRACK_VH}vh` }} />}

      <nav className="nav" aria-label="Journey">
        {nav.map(([label, Icon, p]) => (
          <button key={label} type="button" onClick={() => go(p)}>
            <Icon size={19} strokeWidth={1.25} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {rsvpOpen && <RsvpSheet guest={guest === SKY.guestFallback ? '' : guest} onClose={() => setRsvpOpen(false)} />}

      {/* Loading screen and the cloud curtain */}
      {!rm && (
        <div className="curtain" aria-hidden={loaded}>
          <div className="curtain-veil" />
          <img className="cloud-half l" src={SKY.media.clouds} alt="" />
          <img className="cloud-half r" src={SKY.media.clouds} alt="" />
          <Monogram size={110} />
          <div className="loader">
            <Monogram size={96} />
            <p className="loader-title">{SKY.title}</p>
            <div className="loader-bar">
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RsvpSheet({ guest, onClose }: { guest: string; onClose: () => void }) {
  const [name, setName] = useState(guest);
  const [attending, setAttending] = useState<'yes' | 'no' | ''>('');
  const [guests, setGuests] = useState('1');
  const [wish, setWish] = useState('');
  const [stage, setStage] = useState<'form' | 'sending' | 'done'>('form');
  const [error, setError] = useState('');

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please tell us your name.');
    if (!attending) return setError('Please let us know if you can join us.');
    setError('');
    setStage('sending');
    try {
      await sendRsvp({ fullName: name, wish, attendance: attending, guests, invitedAs: guest || name });
      setStage('done');
    } catch {
      setStage('form');
      setError('Something went wrong. Please try again.');
    }
  };

  return (
    <div className="sheet-wrap" role="dialog" aria-modal="true" aria-label="RSVP" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sheet-x" onClick={onClose} aria-label="Close">
          <X size={18} strokeWidth={1.4} />
        </button>
        {stage === 'done' ? (
          <div className="sheet-done">
            <Monogram size={80} />
            <p className="script thanks">Thank you</p>
            <p className="body">Your reply has reached us with love.</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <p className="kicker">Kindly Reply</p>
            <label>
              Your name
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </label>
            <div className="choice">
              <button type="button" className={attending === 'yes' ? 'on' : ''} onClick={() => setAttending('yes')}>
                Joyfully accept
              </button>
              <button type="button" className={attending === 'no' ? 'on' : ''} onClick={() => setAttending('no')}>
                Regretfully decline
              </button>
            </div>
            {attending === 'yes' && (
              <label>
                Number of guests
                <select value={guests} onChange={(e) => setGuests(e.target.value)}>
                  {['1', '2', '3', '4', '5'].map((n) => <option key={n}>{n}</option>)}
                </select>
              </label>
            )}
            <label>
              A wish for the couple <em>(optional)</em>
              <textarea value={wish} onChange={(e) => setWish(e.target.value)} rows={3} maxLength={500} />
            </label>
            {error && <p className="err">{error}</p>}
            <button className="rsvp-btn wide" disabled={stage === 'sending'}>
              {stage === 'sending' ? 'Sending…' : 'Send RSVP'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
