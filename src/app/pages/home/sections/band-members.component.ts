import { Component } from '@angular/core';

export interface BandMember {
  name: string;
  /** Instagram handle, without the @. Unset → links to the band's account. */
  instagram?: string;
  /** Local copy of their Instagram profile picture (IG CDN links expire). */
  photo: string;
}

/** The line-up, left to right. Photos live in assets/images/members/. */
export const BAND_MEMBERS: BandMember[] = [
  { name: 'Mike', photo: 'assets/images/members/mike.webp' },
  { name: 'Shanny', photo: 'assets/images/members/shanny.webp' },
  { name: 'Trev', instagram: 'tecvor32', photo: 'assets/images/members/trev.webp' },
  { name: 'Geo', instagram: '_geo_smith_', photo: 'assets/images/members/geo.webp' },
];

const BAND_INSTAGRAM = 'bandcalledchef';

/** The kitchen staff: a toque-topped portrait per member, linking to their Instagram. */
@Component({
  selector: 'app-band-members',
  standalone: true,
  template: `
    <ul class="crew" aria-label="Band members">
      @for (m of members; track m.name) {
        <li>
          <a
            class="cook"
            [href]="'https://instagram.com/' + (m.instagram ?? bandInstagram)"
            target="_blank"
            rel="noopener"
            [attr.aria-label]="m.name + ' on Instagram'"
          >
            <span class="portrait">
              <img [src]="m.photo" [alt]="m.name" width="160" height="160" loading="lazy" decoding="async" />
              <svg class="toque" viewBox="0 0 64 56" aria-hidden="true">
                <path
                  class="puff"
                  d="M14 38c-7.5-1.2-12-7-10.6-13.4C4.9 18 11.2 14 17.6 15.6 19.4 8.4 25.4 4 32 4s12.6 4.4 14.4 11.6C52.8 14 59.1 18 60.6 24.6 62 31 57.5 36.8 50 38z"
                />
                <path class="pleat" d="M24 22c1 5 1.6 10 1.8 16M40 22c-1 5-1.6 10-1.8 16M32 18v20" />
                <rect class="band" x="13" y="37" width="38" height="13" rx="2.5" />
              </svg>
            </span>
            <span class="name">{{ m.name }}</span>
            @if (m.instagram) {
              <span class="handle">&#64;{{ m.instagram }}</span>
            }
          </a>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }
    .crew {
      list-style: none;
      margin: 0 auto;
      padding: 0;
      max-width: 880px;
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 2.25rem 2rem;
    }
    .cook {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      width: 132px;
      color: var(--chef-cream);
      text-decoration: none;
      text-align: center;
    }
    .portrait {
      position: relative;
      display: block;
      width: 112px;
      aspect-ratio: 1;
      margin-top: 30px; /* headroom for the hat */
      margin-bottom: 0.4rem;
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid var(--chef-cream);
      box-shadow: 0 0 0 3px var(--chef-orange);
      background: var(--chef-ink-2);
      transition: box-shadow 0.2s ease;
    }
    .toque {
      position: absolute;
      left: 50%;
      top: -42px;
      width: 66px;
      transform: translateX(-30%) rotate(14deg);
      transform-origin: 30% 100%;
      filter: drop-shadow(0 3px 2px rgba(0, 0, 0, 0.35));
      transition: transform 0.28s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    .puff,
    .band {
      fill: var(--chef-white);
      stroke: var(--chef-ink);
      stroke-width: 2.5;
      stroke-linejoin: round;
    }
    .pleat {
      fill: none;
      stroke: rgba(26, 20, 34, 0.28);
      stroke-width: 2;
      stroke-linecap: round;
    }
    .name {
      font-family: var(--font-display);
      font-size: var(--step-0);
      line-height: 1.15;
    }
    .handle {
      font-size: var(--step--1);
      opacity: 0.7;
    }
    /* Tip of the hat on hover. */
    .cook:hover .toque,
    .cook:focus-visible .toque {
      transform: translateX(-30%) translateY(-10px) rotate(-8deg);
    }
    .cook:hover img,
    .cook:focus-visible img {
      box-shadow: 0 0 0 6px var(--chef-orange);
    }
    .cook:focus-visible {
      outline: none;
    }
    .cook:focus-visible .name {
      text-decoration: underline;
      text-underline-offset: 3px;
    }
    @media (prefers-reduced-motion: reduce) {
      .toque {
        transition: none;
      }
    }
    @media (max-width: 768px) {
      .crew {
        gap: 1.75rem 1rem;
      }
      .cook {
        width: 108px;
      }
      .portrait {
        width: 88px;
        margin-top: 24px;
      }
      .toque {
        width: 52px;
        top: -33px;
      }
    }
  `,
})
export class BandMembersComponent {
  readonly members = BAND_MEMBERS;
  readonly bandInstagram = BAND_INSTAGRAM;
}
