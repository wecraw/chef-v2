import { Show } from './shows.service';
import { venueAddress } from './venues';

const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "2027-01-08" as a local date (no UTC drift). */
function localDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Poster-style date parts: { day: 'FRI', month: 'JAN', date: 8, dd: '08', year: 2027 }. */
export function marqueeDate(iso: string) {
  const d = localDate(iso);
  return {
    day: DAYS[d.getDay()],
    month: MONTHS[d.getMonth()],
    date: d.getDate(),
    dd: String(d.getDate()).padStart(2, '0'),
    year: d.getFullYear(),
  };
}

/** "Friday, January 8" */
export function longDate(iso: string): string {
  return localDate(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

/** "Tonight", "Tomorrow", "In 20 days". */
export function countdown(iso: string, today = new Date()): string {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((localDate(iso).getTime() - start.getTime()) / 86_400_000);
  if (days <= 0) return 'Tonight';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** Escape text for an iCalendar property value (RFC 5545 §3.3.11). */
function icsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/** Fold lines longer than 75 octets, as RFC 5545 asks (approximated by characters). */
function fold(line: string): string {
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 73) parts.push(line.slice(i, i + 73));
  return parts.join('\r\n ');
}

function icsDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

/**
 * An all-day calendar event for a show, built in the browser. Shows have a
 * date but no set time, so the event covers the day.
 */
export function showIcs(show: Show, allShows: Show[] = [show]): string {
  const start = localDate(show.date);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  const address = show.address?.trim() || venueAddress(show.name, allShows);
  const location = address ? `${show.name}, ${address}` : show.name;
  const rawTicketUrl = !show.atDoor && show.ticketsAvailable ? show.ticketUrl?.trim() ?? '' : '';
  const ticketUrl = rawTicketUrl && !/^https?:\/\//i.test(rawTicketUrl) ? `https://${rawTicketUrl}` : rawTicketUrl;
  const details = [
    'C.H.E.F. live in Chicago.',
    show.atDoor ? 'Tickets at the door.' : ticketUrl ? `Tickets: ${ticketUrl}` : '',
    'https://bandcalledchef.com',
  ]
    .filter(Boolean)
    .join('\n');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//C.H.E.F.//bandcalledchef.com//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${show.id || show.date + '-' + show.name.replace(/\W+/g, '')}@bandcalledchef.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(start)}`,
    `DTEND;VALUE=DATE:${icsDate(end)}`,
    `SUMMARY:${icsText(`C.H.E.F. at ${show.name}`)}`,
    `LOCATION:${icsText(location)}`,
    `DESCRIPTION:${icsText(details)}`,
    ...(ticketUrl ? [`URL:${ticketUrl}`] : []),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

/** Download the show as an .ics file, which phones open in their calendar app. */
export function downloadShowIcs(show: Show, allShows: Show[] = [show]) {
  const blob = new Blob([showIcs(show, allShows)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chef-${show.date}-${show.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`.replace(/-+\./, '.');
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
