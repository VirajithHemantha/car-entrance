/**
 * Every detail of the /sky invitation lives here. Edit this file only.
 * Personal link: /sky?guest=Mr.%20%26%20Mrs.%20Perera
 */
export const SKY = {
  title: 'The Journey to Forever',
  bride: { name: 'Chathuri', fullName: 'Chathuri Perera', parents: 'Mr. & Mrs. Sunil Perera', photo: '' },
  groom: { name: 'Deshan', fullName: 'Deshan Fernando', parents: 'Mr. & Mrs. Ajith Fernando', photo: '' },
  monogram: ['C', 'D'] as const,

  /** Ceremony start and end, Sri Lanka time. */
  start: '2027-03-06T10:00:00+05:30',
  end: '2027-03-06T16:30:00+05:30',
  date: { weekday: 'Saturday', day: '06', month: 'March', year: '2027' },
  timeText: 'Ten o’clock in the morning',

  programme: [
    { time: '10:00', ampm: 'AM', title: 'Arrival of Guests', icon: 'sparkles' },
    { time: '10:05', ampm: 'AM', title: 'Wedding Ceremony', icon: 'rings' },
    { time: '12:00', ampm: 'PM', title: 'Wedding Reception', icon: 'glass' },
    { time: '04:00', ampm: 'PM', title: 'Bride & Groom Departure', icon: 'heart' },
  ] as const,

  venue: {
    name: 'The Grand Hotel',
    address: 'Grand Hotel Road, Nuwara Eliya, Sri Lanka',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Grand+Hotel+Nuwara+Eliya',
  },

  guestFallback: 'Our Dearest Guest',

  media: {
    video: '/sky/journey.mp4',
    start: '/sky/start.jpg',
    venue: '/sky/venue.jpg',
    clouds: '/sky/clouds.webp',
  },

  /**
   * Scroll progress (0–1) → video time (s). The video rises through the clouds
   * until ~3.2 s, descends to ~6 s and holds on the venue at the end.
   */
  videoMap: [
    [0, 0],
    [0.745, 3.2],
    [0.85, 6.2],
    [0.94, 9.9],
    [1, 9.9],
  ] as [number, number][],
} as const;

export function readGuest(): string {
  const p = new URLSearchParams(window.location.search);
  const name = (p.get('guest') || p.get('name') || '').trim().replace(/\s+/g, ' ');
  return name.slice(0, 60) || SKY.guestFallback;
}

export function calendarUrl(): string {
  const f = (s: string) => new Date(s).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${SKY.bride.name} & ${SKY.groom.name} · Wedding`,
    dates: `${f(SKY.start)}/${f(SKY.end)}`,
    location: `${SKY.venue.name}, ${SKY.venue.address}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}
