import { ChangeDetectionStrategy, Component, Input, computed, inject, signal } from '@angular/core';
import { PlayerService } from './player.service';
import { Track } from './tracks';

const RING_R = 22;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Round play/pause button for one track. For the track that is playing, a
 * ring around it fills with the clip's progress (and spins while loading).
 */
@Component({
  selector: 'app-play-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="play"
      [class.current]="current()"
      [class.loading]="loading()"
      [class.lg]="size === 'lg'"
      (click)="toggle($event)"
      [attr.aria-label]="(on() ? 'Pause ' : 'Play ') + track$()?.title"
    >
      <span class="disc">
        <svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle class="track" cx="24" cy="24" [attr.r]="r" />
          <circle
            class="fill"
            cx="24"
            cy="24"
            [attr.r]="r"
            [attr.stroke-dasharray]="c"
            [attr.stroke-dashoffset]="ringOffset()"
          />
        </svg>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
          @if (on()) {
            <path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z" />
          } @else {
            <path d="M8 4.5v15l12-7.5z" />
          }
        </svg>
      </span>
    </button>
  `,
  styles: `
    /*
     * The button is the tap area (at least 44px); .disc inside it is what
     * you see. For the small size the disc is smaller than the tap area, and
     * a negative margin keeps the extra out of the layout, so the disc lines
     * up with whatever is beside it.
     */
    :host {
      display: inline-block;
      flex: none;
      line-height: 0;
    }
    .play {
      --disc: 30px;
      --hit: 44px;
      --shadow: 2px;
      display: grid;
      place-items: center;
      width: var(--hit);
      height: var(--hit);
      margin: calc((var(--disc) - var(--hit)) / 2);
      padding: 0;
      border: none;
      border-radius: 50%;
      background: none;
      cursor: pointer;
    }
    .play.lg {
      --disc: 60px;
      --hit: 60px;
      --shadow: 4px;
    }
    .disc {
      position: relative;
      display: grid;
      place-items: center;
      width: var(--disc);
      height: var(--disc);
      border-radius: 50%;
      background: var(--chef-ink);
      color: var(--chef-cream);
      box-shadow: 0 6px 14px -6px rgba(26, 20, 34, 0.6);
      transition: background-color 0.2s, color 0.2s, transform 0.2s, box-shadow 0.25s;
    }
    .play:hover .disc,
    .current .disc {
      background: var(--chef-orange);
      color: var(--chef-black);
      box-shadow: 0 8px 22px -6px rgba(255, 130, 0, 0.75);
    }
    .play:hover .disc {
      transform: scale(1.06);
    }
    .play:active .disc {
      transform: scale(0.94);
    }
    .play:focus-visible {
      outline: none;
    }
    .play:focus-visible .disc {
      outline: 3px solid var(--chef-orange);
      outline-offset: 5px;
    }
    .icon {
      width: 46%;
      height: 46%;
      fill: currentColor;
      /* The play triangle looks off-centre unless nudged right a touch. */
      transform: translateX(4%);
    }
    .ring {
      position: absolute;
      inset: -5px;
      width: calc(100% + 10px);
      height: calc(100% + 10px);
      transform: rotate(-90deg);
      opacity: 0;
      transition: opacity 0.2s;
      pointer-events: none;
    }
    .lg .ring {
      inset: -7px;
      width: calc(100% + 14px);
      height: calc(100% + 14px);
    }
    .ring circle {
      fill: none;
      stroke-width: 3;
    }
    .ring .track {
      stroke: rgba(26, 20, 34, 0.18);
    }
    .ring .fill {
      stroke: var(--chef-tomato);
      stroke-linecap: round;
      transition: stroke-dashoffset 0.25s linear;
    }
    .current .ring {
      opacity: 1;
    }
    .loading .ring {
      animation: spin 0.9s linear infinite;
    }
    .loading .ring .fill {
      stroke-dashoffset: 96.8; /* ~70% of the ring (2π·22) */
      transition: none;
    }
    @keyframes spin {
      from {
        transform: rotate(-90deg);
      }
      to {
        transform: rotate(270deg);
      }
    }
    @media (max-width: 576px) {
      .play {
        --disc: 28px;
      }
      .play.lg {
        --disc: 52px;
        --hit: 52px;
      }
    }
  `,
})
export class PlayButtonComponent {
  private player = inject(PlayerService);
  readonly track$ = signal<Track | null>(null);

  @Input({ required: true }) set track(t: Track) {
    this.track$.set(t);
  }
  /** 'lg' for the featured single. */
  @Input() size: 'md' | 'lg' = 'md';

  readonly r = RING_R;
  readonly c = RING_C;
  readonly current = computed(() => this.player.current()?.id === this.track$()?.id);
  readonly on = computed(() => this.current() && this.player.isOn());
  readonly loading = computed(() => this.current() && this.player.status() === 'loading');
  readonly ringOffset = computed(() =>
    this.current() ? RING_C * (1 - this.player.progress()) : RING_C
  );

  toggle(event: Event) {
    // Don't also trigger a click handler on whatever contains the button.
    event.stopPropagation();
    const t = this.track$();
    if (t) this.player.toggle(t);
  }
}
