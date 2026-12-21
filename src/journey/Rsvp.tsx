import { useRef, useState, type FormEvent } from 'react';
import gsap from 'gsap';

import { sendRsvp } from '../utils/rsvp';
import { WEDDING } from './config';
import { Petals } from './Petals';

type Stage = 'form' | 'sending' | 'sealed';

export function Rsvp({ guest }: { guest: string }) {
  const ref = useRef<HTMLElement>(null);
  const [name, setName] = useState(guest);
  const [attending, setAttending] = useState<'yes' | 'no' | ''>('');
  const [guests, setGuests] = useState('1');
  const [wish, setWish] = useState('');
  const [stage, setStage] = useState<Stage>('form');
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please tell us your name.');
    if (!attending) return setError('Please let us know if you can join us.');
    setError('');
    setStage('sending');
    try {
      await sendRsvp({ fullName: name, wish, attendance: attending, guests, invitedAs: guest || name });
      setStage('sealed');
      requestAnimationFrame(() => {
        const q = gsap.utils.selector(ref);
        gsap
          .timeline()
          .fromTo(q('.env'), { autoAlpha: 0, scale: 0.7, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.8, ease: 'back.out(1.6)' })
          .fromTo(q('.env-letter'), { y: -70 }, { y: 0, duration: 0.9, ease: 'power2.inOut' }, 0.4)
          .fromTo(q('.env-flap'), { rotationX: 180 }, { rotationX: 0, duration: 0.9, ease: 'power2.inOut' }, 1.1)
          .fromTo(q('.env-seal'), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.6, ease: 'back.out(3)' }, 1.9)
          .fromTo(q('.thanks > *'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.18, duration: 0.8 }, 2.2);
      });
    } catch {
      setStage('form');
      setError('We could not send your reply. Please try again.');
    }
  };

  return (
    <section className="rsvp" id="rsvp" ref={ref} aria-label="RSVP">
      <div className="rsvp-bg" />
      <img className="rsvp-crest" src="/journey/reply-roses.webp" alt="" width={760} height={380} loading="lazy" />
      <div className="rsvp-head">
        <p className="kicker">Kindly Reply</p>
        <h2 className="script">Will you join us?</h2>
      </div>

      <div className="table">
        {stage !== 'sealed' ? (
          <div className="invite-card">
            <form className="rsvp-form" onSubmit={submit}>
              <label className="field">
                <span>Your name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
              </label>
              <div className="field">
                <span>Will you attend?</span>
                <div className="choice" role="radiogroup">
                  <button type="button" role="radio" aria-checked={attending === 'yes'} className={attending === 'yes' ? 'on' : ''} onClick={() => setAttending('yes')}>
                    Joyfully accept
                  </button>
                  <button type="button" role="radio" aria-checked={attending === 'no'} className={attending === 'no' ? 'on' : ''} onClick={() => setAttending('no')}>
                    Regretfully decline
                  </button>
                </div>
              </div>
              {attending === 'yes' && (
                <label className="field">
                  <span>Number of guests</span>
                  <select value={guests} onChange={(e) => setGuests(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="field">
                <span>A wish for the couple (optional)</span>
                <textarea value={wish} onChange={(e) => setWish(e.target.value)} rows={2} maxLength={400} />
              </label>
              {error && <p className="form-error">{error}</p>}
              <button className="send" disabled={stage === 'sending'}>
                {stage === 'sending' ? 'Sealing…' : 'Send with Love'}
              </button>
            </form>
          </div>
        ) : (
          <div className="sealed">
            <div className="env">
              <div className="env-back" />
              <div className="env-letter">
                <span className="script">{name.split(' ')[0]}</span>
              </div>
              <div className="env-front" />
              <div className="env-flap" />
              <div className="env-seal">
                {WEDDING.monogram[0]}
                {WEDDING.monogram[1]}
              </div>
            </div>
            <div className="thanks">
              <p className="script gold-text">Thank you</p>
              <p className="lede">
                {attending === 'yes'
                  ? 'Your reply is sealed with love. We cannot wait to see you.'
                  : 'Your kind wishes are sealed with love. You will be missed.'}
              </p>
            </div>
            <Petals count={22} burst />
          </div>
        )}
      </div>
    </section>
  );
}
