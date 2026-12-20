import { Show, formatShowDate } from './shows.service';
import { venueAddress } from './venues';

const SITE = 'https://bandcalledchef.com/';

const BAND = {
  '@type': 'MusicGroup',
  name: 'C.H.E.F.',
  url: SITE,
};

function absoluteUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

/**
 * Describe shows as schema.org MusicEvents for Google event results.
 * Fields Google reports as missing are filled where the show has the data:
 * `address` comes from the show, else the venue list in venues.ts; `price`
 * comes from the show only. Either is left out when unknown rather than guessed.
 */
export function buildShowEvents(shows: Show[], allShows: Show[] = shows) {
  return shows.map((s) => {
    // Fall back to the venue's known address when the show has none.
    const show = { ...s, address: s.address?.trim() || venueAddress(s.name, allShows) };
    const ticketUrl =
      !show.atDoor && show.ticketsAvailable && show.ticketUrl ? absoluteUrl(show.ticketUrl) : '';
    const hasPrice = typeof show.price === 'number' && show.price >= 0;
    // Tickets have been on sale at least since the show was listed.
    const listedAt = show.createdAt?.toDate?.().toISOString();

    const offer =
      ticketUrl || (show.atDoor && hasPrice)
        ? {
            '@type': 'Offer',
            ...(ticketUrl ? { url: ticketUrl } : {}),
            availability: 'https://schema.org/InStock',
            ...(hasPrice ? { price: show.price, priceCurrency: 'USD' } : {}),
            ...(listedAt ? { validFrom: listedAt } : {}),
          }
        : null;

    const where = show.address ? `${show.name}, ${show.address}` : show.name;

    return {
      '@context': 'https://schema.org',
      '@type': 'MusicEvent',
      name: `C.H.E.F. at ${show.name}`,
      description: `C.H.E.F. plays live at ${where} on ${formatShowDate(show.date)}: Chicago funk with psychedelia, hip hop and jazz.`,
      startDate: show.date,
      // Single-night show: ends the same day it starts.
      endDate: show.date,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      location: {
        '@type': 'Place',
        name: show.name,
        ...(show.address ? { address: show.address } : {}),
      },
      performer: BAND,
      organizer: BAND,
      image: [`${SITE}assets/images/og-image.jpg`],
      ...(offer ? { offers: offer } : {}),
    };
  });
}
