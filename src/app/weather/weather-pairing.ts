import { Track, TRACKS } from '../music/tracks';
import { Sky, Weather } from './weather.service';

/**
 * Which song goes with which weather. First matching rule wins.
 * The band can reorder these or swap track ids; nothing else needs changing.
 */
const RULES: { when: (w: Weather) => boolean; trackId: string }[] = [
  { when: (w) => w.sky === 'storm', trackId: 'fast-johnson' },
  { when: (w) => w.sky === 'snow' || w.temperature <= 32, trackId: 'herbie-jam' },
  { when: (w) => w.sky === 'rain' || w.sky === 'drizzle', trackId: 'let-loose' },
  { when: (w) => w.temperature >= 80, trackId: 'peach-funk' },
  { when: (w) => w.sky === 'fog' || w.sky === 'cloudy', trackId: 'kilgore' },
  { when: () => true, trackId: 'interstate' },
];

const SKY_WORDS: Record<Sky, string> = {
  clear: 'clear',
  partly: 'partly cloudy',
  cloudy: 'grey',
  fog: 'foggy',
  drizzle: 'drizzly',
  rain: 'raining',
  snow: 'snowing',
  storm: 'storming',
};

export interface Pairing {
  track: Track;
  /** e.g. "36° and snowing." */
  conditions: string;
}

/** A song to suit the weather outside. */
export function pairTrack(weather: Weather): Pairing | null {
  const rule = RULES.find((r) => r.when(weather));
  const track = TRACKS.find((t) => t.id === rule?.trackId);
  if (!track) return null;
  return { track, conditions: `${weather.temperature}° and ${SKY_WORDS[weather.sky]}.` };
}
