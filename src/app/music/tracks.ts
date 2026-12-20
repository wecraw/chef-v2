export interface Track {
  id: string;
  title: string;
  year: number;
  cover: string;
  /**
   * 30-second preview clip. These are Apple's preview files (they allow
   * cross-origin reads, which the logo's audio analysis needs). Swap in
   * self-hosted clips under assets/audio/ to pick the section that plays;
   * the Amplify rewrite rule must allow the file extension first.
   */
  preview: string;
  spotify: string;
  apple: string;
}

/** In the order the Music grid shows them; playback continues down this list. */
export const TRACKS: Track[] = [
  {
    id: 'kilgore',
    title: 'Kilgore',
    year: 2023,
    cover: 'assets/images/kilgore.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview116/v4/f8/c8/e4/f8c8e415-42a9-bf47-6980-9d71914ba6e5/mzaf_14134972581140556336.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/2yXUcLQFQM8PGVOW2B9sMo',
    apple: 'https://music.apple.com/us/album/kilgore/1694537189?i=1694537191',
  },
  {
    id: 'peach-funk',
    title: 'Peach Funk',
    year: 2024,
    cover: 'assets/images/peach_funk.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/a1/06/28/a10628db-791c-cf43-0f6d-ee73f606419c/mzaf_3427646674888840187.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/3nokHVueV9TLQrVEwzKsu3',
    apple: 'https://music.apple.com/us/album/peach-funk/1726161481?i=1726161482',
  },
  {
    id: 'herbie-jam',
    title: 'Herbie Jam',
    year: 2023,
    cover: 'assets/images/herbie_jam.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview126/v4/e4/75/ee/e475eee0-9789-fa9b-012d-d1107b6985ee/mzaf_17222208297925680358.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/3msEvJljAOEYFE9oiLu98Z',
    apple: 'https://music.apple.com/us/album/herbie-jam/1717589032?i=1717589033',
  },
  {
    id: 'fast-johnson',
    title: 'Fast Johnson',
    year: 2024,
    cover: 'assets/images/fast_johnson.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/2b/ae/9c/2bae9c1e-1ed8-193f-587e-cff78e0b9488/mzaf_2104828141578160535.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/1PA6WpPOjmEtFqVIl3whqE',
    apple: 'https://music.apple.com/us/album/fast-johnson/1757014199?i=1757014200',
  },
  {
    id: 'let-loose',
    title: 'Let Loose',
    year: 2025,
    cover: 'assets/images/let_loose.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/b1/4d/d4/b14dd42f-c565-ce3a-60eb-973e54693545/mzaf_3638666190372763580.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/1sIzvVlPN5DbiI1BSVKvja',
    apple: 'https://music.apple.com/us/album/let-loose/1820099346?i=1820099347',
  },
  {
    id: 'interstate',
    title: 'Interstate',
    year: 2026,
    cover: 'assets/images/interstate.webp',
    preview:
      'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/d9/37/e0/d937e097-8247-fc2a-d6d6-a02c02a62bcf/mzaf_774800900031209961.plus.aac.p.m4a',
    spotify: 'https://open.spotify.com/track/08qk58o4hsiN96ctc4M7wV',
    apple: 'https://music.apple.com/us/album/interstate/6793409988?i=6793409989',
  },
];

export const FEATURED_TRACK_ID = 'interstate';
