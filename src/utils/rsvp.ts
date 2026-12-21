/**
 * Google Apps Script Web App URL for RSVPs (see google-apps-script/SETUP.md).
 * Paste the URL from Deploy > New deployment here.
 */
export const RSVP_SCRIPT_URL: string =
  'https://script.google.com/macros/s/AKfycbzNmjNZqWly2yZIrEVX9cVFnUbgVA31Oy5wv4DUwsSXKRFWtimrm7xEu2AqlvyN67X4ZQ/exec';

export const isRsvpConfigured = () => /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(RSVP_SCRIPT_URL);

export interface RsvpPayload {
  fullName: string;
  wish: string;
  attendance: 'yes' | 'no';
  guests: string;
  invitedAs: string;
}

/** Until the sheet is connected, replies go by WhatsApp to this number (RSVP 1). */
export const RSVP_WHATSAPP = '94771234567';

function openWhatsAppRsvp(data: RsvpPayload) {
  const name = data.fullName.trim();
  const wish = data.wish.trim() ? `\n\nOur wish for you: ${data.wish.trim()}` : '';
  const reply =
    data.attendance === 'yes'
      ? `I will joyfully attend Deshan & Chathuri's homecoming on 6 March 2027. Number of guests: ${data.guests || '1'}.`
      : `Regretfully, I will not be able to attend Deshan & Chathuri's homecoming on 6 March 2027. Wishing you both all the best!`;
  const text = `Hi! This is ${name}. ${reply}${wish}`;
  window.open(`https://wa.me/${RSVP_WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
}

/** Send one RSVP to the sheet, or by WhatsApp if no sheet is connected. */
export async function sendRsvp(data: RsvpPayload): Promise<void> {
  if (!isRsvpConfigured()) {
    openWhatsAppRsvp(data);
    return;
  }

  // URL-encoded body keeps this a "simple" request, so Apps Script reads it via e.parameter
  const body = new URLSearchParams({
    fullName: data.fullName.trim(),
    wish: data.wish.trim(),
    attendance: data.attendance,
    guests: data.attendance === 'yes' ? data.guests : '0',
    invitedAs: data.invitedAs,
    pageUrl: window.location.href,
  });

  // Apps Script does not send CORS headers, so the response is opaque; a network failure still throws
  await fetch(RSVP_SCRIPT_URL, { method: 'POST', mode: 'no-cors', body });
}
