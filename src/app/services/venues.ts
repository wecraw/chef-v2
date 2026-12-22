import { Show } from './shows.service';

/**
 * Street addresses of venues C.H.E.F. plays, keyed by venue name as shows use
 * it. Shows without their own address fall back to this list (for Google event
 * listings and to pre-fill the admin editor). Add new venues here.
 * Checked against venue listings on 2026-12-19.
 */
const VENUE_ADDRESSES: Record<string, string> = {
  'Beat Kitchen': '2100 W Belmont Ave, Chicago, IL 60618',
  'Cubby Bear': '1059 W Addison St, Chicago, IL 60613',
  'Gman Tavern': '3740 N Clark St, Chicago, IL 60613',
  'Hard Rock Cafe': '63 W Ontario St, Chicago, IL 60654',
  "Lilly's": '2515 N Lincoln Ave, Chicago, IL 60614',
  'Lincoln Hall': '2424 N Lincoln Ave, Chicago, IL 60614',
  "Martyrs'": '3855 N Lincoln Ave, Chicago, IL 60613',
  'Schubas Tavern': '3159 N Southport Ave, Chicago, IL 60657',
  'The Burlington': '3425 W Fullerton Ave, Chicago, IL 60647',
};

/** "The Burlington" / "burlington", "Martyrs'" / "Martyrs", "GMan" / "Gman" all match. */
function venueKey(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]/g, '');
}

const BY_KEY = new Map(Object.entries(VENUE_ADDRESSES).map(([name, addr]) => [venueKey(name), addr]));

/**
 * Best known address for a venue: one an admin entered on another show at the
 * same venue (most recent first), else the built-in list. '' if unknown.
 */
export function venueAddress(name: string, otherShows: Show[] = []): string {
  const key = venueKey(name);
  if (!key) return '';
  const entered = [...otherShows]
    .sort((a, b) => b.date.localeCompare(a.date))
    .find((s) => s.address?.trim() && venueKey(s.name) === key);
  return entered?.address?.trim() || BY_KEY.get(key) || '';
}

/** Venue name with typographic apostrophes, for display: "Martyrs’". */
export function venueLabel(name: string): string {
  return (name || '').replace(/'/g, '’');
}

/** Street and city, without the state and zip: "3855 N Lincoln Ave, Chicago". */
export function shortAddress(address: string): string {
  return address.replace(/,\s*[A-Z]{2}(\s+\d{5}(-\d{4})?)?$/, '');
}
