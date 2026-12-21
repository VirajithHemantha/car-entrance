import { useEffect, useState } from 'react';
import { WEDDING } from './config';

export function useCountdown(iso: string) {
  const target = new Date(iso).getTime();
  const calc = () => {
    const ms = Math.max(0, target - Date.now());
    const s = Math.floor(ms / 1000);
    return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
  };
  const [v, setV] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setV(calc()), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return v;
}

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Android → Google Calendar; everything else → an .ics file (opens Calendar on iOS / macOS). */
export function addToCalendar() {
  const title = `${WEDDING.groom} & ${WEDDING.bride} — Wedding`;
  const where = `${WEDDING.venue.name}, ${WEDDING.venue.address}`;
  if (/android/i.test(navigator.userAgent)) {
    const u = new URL('https://calendar.google.com/calendar/render');
    u.searchParams.set('action', 'TEMPLATE');
    u.searchParams.set('text', title);
    u.searchParams.set('dates', `${stamp(WEDDING.date)}/${stamp(WEDDING.endDate)}`);
    u.searchParams.set('location', where);
    u.searchParams.set('details', `${WEDDING.title} · ${location.origin}${location.pathname}`);
    window.open(u.toString(), '_blank', 'noopener');
    return;
  }
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Journey to Forever//EN',
    'BEGIN:VEVENT',
    `UID:${stamp(WEDDING.date)}-${WEDDING.groom}-${WEDDING.bride}@journey`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(WEDDING.date)}`,
    `DTEND:${stamp(WEDDING.endDate)}`,
    `SUMMARY:${title}`,
    `LOCATION:${where.replace(/,/g, '\\,')}`,
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${title}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
  a.download = 'wedding.ics';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}
