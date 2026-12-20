import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  OnDestroy,
  inject,
} from '@angular/core';
import { AudioFrame, PlayerService } from './player.service';

/** Vertical centre line of the logo's bars, in viewBox units. */
const MID_Y = 64;
const BAR_W = 11;
/** Distance between the logo's side bars (x=0 and x=19). */
const BAR_STEP = 19;

/**
 * Logo bar → frequency band. Low bands drive the letters in the middle and
 * higher ones drive bars further out, so the logo spreads like a spectrum.
 * Left and right take neighbouring bands, so they move almost but not
 * exactly in mirror.
 */
const LETTER_BANDS = [1, 0, 2, 3]; // C, H, E, F
const PILLS = [
  { x: 19, h: 38, band: 4, grow: 56 }, // left inner
  { x: 219, h: 38, band: 5, grow: 56 }, // right inner
  { x: 0, h: 22, band: 6, grow: 52 }, // left outer
  { x: 238, h: 22, band: 7, grow: 52 }, // right outer
];
const EXTRA_GROW = [58, 46, 36, 28, 22];

interface Extra {
  x: number;
  band: number;
  grow: number;
}

/**
 * The C.H.E.F. wordmark as inline SVG. Whenever music plays through
 * PlayerService, the side bars work as level meters, the letters stretch with
 * the low end and the four dots hop on the kick. With `spread`, extra bars
 * appear beyond each side while music plays and fold back into nothing after.
 * At rest it is exactly the static logo.
 */
@Component({
  selector: 'app-chef-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 249 128" role="img" aria-label="C.H.E.F.">
      @if (extras.length) {
        <g class="extras">
          @for (e of extras; track e.x) {
            <rect data-extra [attr.x]="e.x" [attr.y]="midY - 5.5" width="11" height="11" rx="5.5" />
          }
        </g>
      }
      @for (p of pills; track p.x) {
        <rect data-pill [attr.x]="p.x" [attr.y]="midY - p.h / 2" width="11" [attr.height]="p.h" rx="5.5" />
      }
      <path data-letter d="m61.5,75c-3.04,0-5.5,2.46-5.5,5.5v14.92c-.03.98-.12,3.58-3.5,3.58s-3.47-2.6-3.5-3.5v-62.92c.03-.98.12-3.58,3.5-3.58s3.47,2.6,3.5,3.5v15c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5v-15c0-5.83-3.86-14.5-14.5-14.5s-14.5,8.67-14.5,14.5v63c0,5.83,3.86,14.5,14.5,14.5s14.5-8.67,14.5-14.5v-15c0-3.04-2.46-5.5-5.5-5.5Z" />
      <path data-letter d="m109.5,0c-3.04,0-5.5,2.46-5.5,5.5v53h-7V5.5c0-3.04-2.46-5.5-5.5-5.5s-5.5,2.46-5.5,5.5v53h-12.5c-3.04,0-5.5,2.46-5.5,5.5s2.46,5.5,5.5,5.5h12.5v53c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5v-53h7v53c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5V5.5c0-3.04-2.46-5.5-5.5-5.5Z" />
      <path data-letter d="m148.5,0c-10.64,0-14.5,8.67-14.5,14.5v99c0,5.83,3.86,14.5,14.5,14.5s14.5-8.67,14.5-14.5v-33.1c0-3.04-2.46-5.5-5.5-5.5s-5.5,2.46-5.5,5.5v33.1c0,1.6-.61,3.5-3.5,3.5-.93,0-3.38,0-3.5-3.5v-44h12.5c3.04,0,5.5-2.46,5.5-5.5s-2.46-5.5-5.5-5.5h-12.5V14.5c0-1.6.61-3.5,3.5-3.5.93,0,3.38,0,3.5,3.5v33c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5V14.5c0-5.83-3.86-14.5-14.5-14.5Z" />
      <path data-letter d="m196.5,18c-10.64,0-14.5,8.67-14.5,14.5v72c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5v-35s12.5,0,12.5,0c3.04,0,5.5-2.46,5.5-5.5s-2.46-5.5-5.5-5.5h-12.5v-25.92c.03-.98.12-3.58,3.5-3.58s3.47,2.6,3.5,3.5v15c0,3.04,2.46,5.5,5.5,5.5s5.5-2.46,5.5-5.5v-15c0-5.83-3.86-14.5-14.5-14.5Z" />
      <circle data-dot cx="76.5" cy="104.5" r="5.5" />
      <circle data-dot cx="124.5" cy="122.5" r="5.5" />
      <circle data-dot cx="172.5" cy="122.5" r="5.5" />
      <circle data-dot cx="205.5" cy="104.5" r="5.5" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
      fill: currentColor;
    }
    path,
    circle {
      transform-box: fill-box;
      transform-origin: center;
    }
    .extras {
      opacity: 0;
      transition: opacity 0.6s ease;
    }
    svg.live .extras {
      opacity: 1;
    }
  `,
})
export class ChefLogoComponent implements AfterViewInit, OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private player = inject(PlayerService);

  readonly midY = MID_Y;
  readonly pills = PILLS;
  extras: Extra[] = [];

  /** Extra bars to grow out of each side while music plays (0 for none). */
  @Input() set spread(n: number) {
    const extras: Extra[] = [];
    for (let k = 1; k <= n; k++) {
      const grow = EXTRA_GROW[Math.min(k - 1, EXTRA_GROW.length - 1)];
      const band = Math.min(8 + (k - 1) * 2, 14);
      extras.push({ x: -BAR_STEP * k, band, grow });
      extras.push({ x: 238 + BAR_STEP * k, band: band + 1, grow });
    }
    this.extras = extras;
  }

  private svg?: SVGSVGElement;
  private letters: SVGElement[] = [];
  private pillEls: SVGRectElement[] = [];
  private extraEls: SVGRectElement[] = [];
  private dots: SVGElement[] = [];
  private dotLift = [0, 0, 0, 0];
  private kickHistory = new Float32Array(12);
  private unsubscribe?: () => void;

  ngAfterViewInit() {
    this.collect();
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      this.unsubscribe = this.player.onFrame((f) => this.render(f));
    }
  }

  ngOnDestroy() {
    this.unsubscribe?.();
  }

  private collect() {
    const root = this.host.nativeElement;
    this.svg = root.querySelector('svg') ?? undefined;
    this.letters = Array.from(root.querySelectorAll<SVGElement>('[data-letter]'));
    this.pillEls = Array.from(root.querySelectorAll<SVGRectElement>('[data-pill]'));
    this.extraEls = Array.from(root.querySelectorAll<SVGRectElement>('[data-extra]'));
    this.dots = Array.from(root.querySelectorAll<SVGElement>('[data-dot]'));
  }

  private render({ bands, energy, kick }: AudioFrame) {
    // `spread` may have changed the number of extra bars since the last frame.
    if (this.extraEls.length !== this.extras.length) this.collect();
    this.svg?.classList.toggle('live', energy > 0.015);

    for (let i = 0; i < this.letters.length; i++) {
      // Letters stretch with their band and punch on the kick.
      const level = 0.6 * bands[LETTER_BANDS[i]] + 0.4 * kick;
      this.letters[i].style.transform = `scaleY(${(1 + 0.12 * level).toFixed(4)})`;
    }

    for (let i = 0; i < this.pillEls.length; i++) {
      const p = PILLS[i];
      this.setBar(this.pillEls[i], p.h + bands[p.band] * p.grow);
    }

    for (let i = 0; i < this.extraEls.length; i++) {
      const e = this.extras[i];
      if (!e) continue;
      const level = bands[e.band];
      this.setBar(this.extraEls[i], BAR_W + level * e.grow);
      this.extraEls[i].style.opacity = (0.45 + 0.55 * level).toFixed(3);
    }

    // The dots hop on each kick, one after another from left to right.
    this.kickHistory.copyWithin(1, 0);
    this.kickHistory[0] = kick;
    for (let i = 0; i < this.dots.length; i++) {
      const target = this.kickHistory[i * 3] * 13;
      this.dotLift[i] += (target - this.dotLift[i]) * 0.5;
      this.dots[i].style.transform = `translateY(${(-this.dotLift[i]).toFixed(2)}px)`;
    }
  }

  private setBar(el: SVGRectElement, height: number) {
    el.setAttribute('height', height.toFixed(2));
    el.setAttribute('y', (MID_Y - height / 2).toFixed(2));
  }
}
