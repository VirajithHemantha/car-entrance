/**
 * Every invitation detail lives here. Edit this file only to personalise the journey.
 * (Placeholder values: replace them with the real wedding details.)
 *
 * Personal links: /journey.html?guest=Mr.%20%26%20Mrs.%20Perera
 */
export const WEDDING = {
  title: 'The Journey to Forever',
  groom: 'Deshan',
  bride: 'Chathuri',
  monogram: ['D', 'C'] as const,

  invitationLine: 'Together with their families',
  message: 'request the pleasure of your company as they begin their journey to forever.',

  /** Ceremony start, with the Sri Lanka time zone. */
  date: '2027-03-06T18:00:00+05:30',
  /** End time used for the calendar entry. */
  endDate: '2027-03-06T23:30:00+05:30',
  dateParts: { day: '06', month: '03', year: '2027' },
  dateText: 'Saturday, the sixth of March',
  timeText: 'Six o’clock in the evening',

  venue: {
    name: 'The Grand Hotel',
    detail: 'Heritage Grand · Nuwara Eliya',
    address: 'Grand Hotel Road, Nuwara Eliya, Sri Lanka',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Grand+Hotel+Nuwara+Eliya',
  },

  programme: [
    { time: '5.30 PM', title: 'Arrival of Guests', icon: 'lantern' },
    { time: '6.00 PM', title: 'Wedding Ceremony', icon: 'rings' },
    { time: '7.00 PM', title: 'Reception', icon: 'glasses' },
    { time: '8.30 PM', title: 'Photography', icon: 'camera' },
    { time: '11.30 PM', title: 'Departure', icon: 'moon' },
  ] as const,

  guestFallback: 'Our Dearest Guest',
  guestMessage: 'Your presence is the most precious gift as we begin our forever. We would be honoured to have you with us.',

  closingLine: 'We can’t wait to celebrate with you.',

  music: '/Ordinary (Alex Warren) Violin Cover by Violin Valenti.mp3',
} as const;

export type ProgrammeIcon = (typeof WEDDING.programme)[number]['icon'];

export function readGuestName(): string {
  const p = new URLSearchParams(window.location.search);
  const name = (p.get('guest') || p.get('name') || '').trim().replace(/\s+/g, ' ');
  return name.slice(0, 80) || WEDDING.guestFallback;
}
