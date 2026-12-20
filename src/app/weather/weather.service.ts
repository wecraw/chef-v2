import { Injectable, signal } from '@angular/core';

/** Chicago, where the band is from and plays. */
export const CHICAGO = { latitude: 41.8781, longitude: -87.6298 };

/** The handful of conditions the site draws an icon for. */
export type Sky =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export interface Weather {
  /** °F, rounded. */
  temperature: number;
  sky: Sky;
  isDay: boolean;
}

/** Map an Open-Meteo / WMO weather code to a sky. */
export function skyFor(code: number): Sky {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

/**
 * Current Chicago weather from Open-Meteo (free, no key). Fetched once per
 * page load and shared by every weather widget on the page.
 */
@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly state = signal<Weather | null>(null);
  readonly current = this.state.asReadonly();
  private requested = false;

  load() {
    if (this.requested) return;
    this.requested = true;
    const { latitude, longitude } = CHICAGO;
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      '&current_weather=true&temperature_unit=fahrenheit';
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data) => {
        const cw = data?.current_weather;
        if (typeof cw?.temperature !== 'number') return;
        this.state.set({
          temperature: Math.round(cw.temperature),
          sky: skyFor(cw.weathercode ?? 0),
          isDay: cw.is_day !== 0,
        });
      })
      .catch(() => {
        // No weather is fine; the widget just stays hidden.
        this.requested = false;
      });
  }
}
