/** "2027-01-08" as a local date (no UTC drift). */
function localDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** "Friday, January 8" */
export function longDate(iso: string): string {
  return localDate(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

/** "Fri, Jan 8" */
export function shortDate(iso: string): string {
  return localDate(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
