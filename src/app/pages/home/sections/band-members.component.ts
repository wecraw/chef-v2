import { Component } from '@angular/core';

export interface BandMember {
  name: string;
  /** Instagram handle, without the @. Unset → links to the band's account. */
  instagram?: string;
  /** Local copy of their Instagram profile picture (IG CDN links expire). */
  photo: string;
  /** Which hat from assets/images/toques/, and how it sits. */
  hat: { style: 'mushroom' | 'tall-band' | 'pleated' | 'slouch'; tilt: number; shift: number };
}

/** The line-up, left to right. Photos live in assets/images/members/. */
export const BAND_MEMBERS: BandMember[] = [
  { name: 'Mike', instagram: 'deats.beats', photo: 'assets/images/members/mike.webp', hat: { style: 'slouch', tilt: -11, shift: -4 } },
  { name: 'Shanny', instagram: 'ericshannyhanny', photo: 'assets/images/members/shanny.webp', hat: { style: 'pleated', tilt: 8, shift: 6 } },
  { name: 'Trev', instagram: 'tecvor32', photo: 'assets/images/members/trev.webp', hat: { style: 'mushroom', tilt: -5, shift: -2 } },
  { name: 'Geo', instagram: '_geo_smith_', photo: 'assets/images/members/geo.webp', hat: { style: 'tall-band', tilt: 14, shift: 8 } },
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
              <img class="photo" [src]="m.photo" [alt]="m.name" width="160" height="160" loading="lazy" decoding="async" />
              <img
                class="toque"
                [src]="'assets/images/toques/toque-' + m.hat.style + '.svg'"
                [style.--tilt.deg]="m.hat.tilt"
                [style.--shift.px]="m.hat.shift"
                alt=""
                width="76"
                height="108"
              />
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
      margin-top: 104px; /* headroom for the hat */
      margin-bottom: 0.4rem;
    }
    .photo {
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
      top: -84px;
      width: 76px;
      height: auto;
      /* Pivot on the middle of the band so each hat rocks on the head. */
      transform: translateX(calc(-50% + var(--shift, 0px))) rotate(var(--tilt, 0deg));
      transform-origin: 50% 94%;
      filter: drop-shadow(0 4px 3px rgba(0, 0, 0, 0.4));
      transition: transform 0.28s cubic-bezier(0.3, 1.6, 0.5, 1);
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
      transform: translateX(calc(-50% + var(--shift, 0px))) translateY(-12px) rotate(calc(var(--tilt, 0deg) * -0.6));
    }
    .cook:hover .photo,
    .cook:focus-visible .photo {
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
        margin-top: 80px;
      }
      .toque {
        width: 60px;
        top: -66px;
      }
    }
  `,
})
export class BandMembersComponent {
  readonly members = BAND_MEMBERS;
  readonly bandInstagram = BAND_INSTAGRAM;
}
