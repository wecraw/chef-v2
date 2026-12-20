import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Sky } from './weather.service';

interface Pill {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Degrees, about the pill's own centre. */
  r?: number;
}

/* Clouds are stacks of horizontal bars and rain is a row of short vertical
 * ones, the same rounded bars as the logo's level meters. */
const CLOUD: Pill[] = [
  { x: 8, y: 5, w: 9, h: 3.2 },
  { x: 4, y: 9.6, w: 16, h: 3.2 },
  { x: 2, y: 14.2, w: 20, h: 3.2 },
];
const CLOUD_TOP: Pill[] = [
  { x: 8, y: 2, w: 9, h: 3.2 },
  { x: 3, y: 6.6, w: 18, h: 3.2 },
];
const PARTLY_CLOUD: Pill[] = [
  { x: 5, y: 12, w: 11, h: 3.2 },
  { x: 2, y: 16.6, w: 17, h: 3.2 },
];
const FOG: Pill[] = [
  { x: 3, y: 4, w: 13, h: 2.6 },
  { x: 8, y: 8.5, w: 13, h: 2.6 },
  { x: 2, y: 13, w: 16, h: 2.6 },
  { x: 6, y: 17.5, w: 12, h: 2.6 },
];
const DRIZZLE: Pill[] = [
  { x: 5.5, y: 12.5, w: 2.2, h: 3.4 },
  { x: 11, y: 12.5, w: 2.2, h: 3.4 },
  { x: 16.5, y: 12.5, w: 2.2, h: 3.4 },
  { x: 8.2, y: 18, w: 2.2, h: 3.4 },
  { x: 13.8, y: 18, w: 2.2, h: 3.4 },
];
const RAIN: Pill[] = [
  { x: 5.5, y: 12, w: 2.4, h: 6, r: 15 },
  { x: 11, y: 12, w: 2.4, h: 9, r: 15 },
  { x: 16.5, y: 12, w: 2.4, h: 6, r: 15 },
];
const SNOW_DOTS = [
  { cx: 6.5, cy: 14 },
  { cx: 12, cy: 14 },
  { cx: 17.5, cy: 14 },
  { cx: 9.2, cy: 19.5 },
  { cx: 14.8, cy: 19.5 },
];
/** Eight rays around the sun, each a short bar. */
const RAYS = Array.from({ length: 8 }, (_, i) => i * 45);

/**
 * Weather icons drawn in the logo's style: rounded bars and dots, one colour
 * (currentColor). Replaces OpenWeatherMap's stock images.
 */
@Component({
  selector: 'app-weather-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      @switch (sky) {
        @case ('clear') {
          @if (isDay) {
            <circle cx="12" cy="12" r="4.2" />
            @for (a of rays; track a) {
              <rect x="10.8" y="0.8" width="2.4" height="4" rx="1.2" [attr.transform]="'rotate(' + a + ' 12 12)'" />
            }
          } @else {
            <path d="M14 2.5a9.5 9.5 0 1 0 7.5 13.2A7.5 7.5 0 0 1 14 2.5z" />
            <circle cx="20" cy="4.5" r="1.3" />
            <circle cx="22" cy="9" r="0.9" />
          }
        }
        @case ('partly') {
          @if (isDay) {
            <circle cx="16" cy="8" r="3.4" />
            @for (a of rays; track a) {
              <rect x="15.1" y="1" width="1.8" height="2.6" rx="0.9" [attr.transform]="'rotate(' + a + ' 16 8)'" />
            }
          } @else {
            <path d="M16.5 2.5a5.5 5.5 0 1 0 5 8 4.3 4.3 0 0 1-5-8z" />
          }
          @for (p of partlyCloud; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.h / 2" class="front" />
          }
        }
        @case ('cloudy') {
          @for (p of cloud; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.h / 2" />
          }
        }
        @case ('fog') {
          @for (p of fog; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.h / 2" />
          }
        }
        @default {
          @for (p of cloudTop; track $index) {
            <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.h / 2" />
          }
          @switch (sky) {
            @case ('drizzle') {
              @for (p of drizzle; track $index) {
                <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.w / 2" />
              }
            }
            @case ('rain') {
              @for (p of rain; track $index) {
                <rect [attr.x]="p.x" [attr.y]="p.y" [attr.width]="p.w" [attr.height]="p.h" [attr.rx]="p.w / 2"
                  [attr.transform]="'rotate(' + p.r + ' ' + (p.x + p.w / 2) + ' ' + (p.y + p.h / 2) + ')'" />
              }
            }
            @case ('snow') {
              @for (d of snow; track $index) {
                <circle [attr.cx]="d.cx" [attr.cy]="d.cy" r="1.6" />
              }
            }
            @case ('storm') {
              <path d="M13.6 11.5 8.4 17.6h3.4L10.4 23l5.4-6.6h-3.4l1.4-4.9z" />
            }
          }
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      width: 1.25em;
      height: 1.25em;
      line-height: 0;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: currentColor;
      overflow: visible;
    }
    /* The cloud passes in front of the sun or moon with a dark edge. */
    .front {
      stroke: var(--weather-icon-bg, transparent);
      stroke-width: 1.2;
      paint-order: stroke;
    }
  `,
})
export class WeatherIconComponent {
  @Input() sky: Sky = 'clear';
  @Input() isDay = true;

  readonly rays = RAYS;
  readonly cloud = CLOUD;
  readonly cloudTop = CLOUD_TOP;
  readonly partlyCloud = PARTLY_CLOUD;
  readonly fog = FOG;
  readonly drizzle = DRIZZLE;
  readonly rain = RAIN;
  readonly snow = SNOW_DOTS;
}
