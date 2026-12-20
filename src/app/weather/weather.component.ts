import { Component, Input, OnInit, computed, inject } from '@angular/core';
import { PlayerService } from '../music/player.service';
import { WeatherIconComponent } from './weather-icon.component';
import { pairTrack } from './weather-pairing';
import { WeatherService } from './weather.service';

const MAP_URL = 'https://maps.app.goo.gl/T4NR1CodyRx5JxSu5';

/**
 * "Chicago, IL ☼ 36°", linking to a map. With `suggest`, a second line
 * offers a song for the weather that plays on one tap.
 */
@Component({
  selector: 'app-weather',
  standalone: true,
  imports: [WeatherIconComponent],
  template: `
    @if (weather(); as w) {
      <a class="now" [href]="mapUrl" target="_blank" rel="noopener">
        <span class="place">Chicago, IL</span>
        <app-weather-icon [sky]="w.sky" [isDay]="w.isDay"></app-weather-icon>
        <span class="temp">{{ w.temperature }}°</span>
      </a>
      @if (suggest && pairing(); as p) {
        <button
          type="button"
          class="pair"
          [class.on]="player.isCurrent(p.track) && player.isOn()"
          (click)="player.toggle(p.track)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            @if (player.isCurrent(p.track) && player.isOn()) {
              <path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z" />
            } @else {
              <path d="M8 4.5v15l12-7.5z" />
            }
          </svg>
          <span>{{ p.conditions }} Put on <b>{{ p.track.title }}</b>.</span>
        </button>
      }
    }
  `,
  styles: `
    :host {
      display: block;
      color: var(--chef-white);
      font-family: var(--font-text);
      font-size: var(--step--1);
      line-height: var(--lh--1);
      font-weight: 700;
    }
    .now {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      color: inherit;
      text-decoration: none;
    }
    .now:hover .place {
      text-decoration: underline;
    }
    .place {
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-stretch: 112%;
    }
    .temp {
      font-family: var(--font-display);
      font-weight: 400;
      font-size: 1.1em;
    }
    .pair {
      display: flex;
      align-items: center;
      gap: 0.45rem;
      margin-top: 0.4rem;
      padding: 0.3rem 0.6rem 0.3rem 0.4rem;
      font: inherit;
      font-weight: 600;
      text-align: left;
      color: inherit;
      background: rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.5);
      cursor: pointer;
      transition: background-color 0.15s, color 0.15s, border-color 0.15s;
    }
    .pair b {
      font-weight: 800;
    }
    .pair svg {
      flex: none;
      width: 1.1em;
      height: 1.1em;
      fill: currentColor;
    }
    .pair:hover,
    .pair.on {
      background: var(--chef-orange);
      border-color: var(--chef-orange);
      color: var(--chef-black);
    }
    .pair:focus-visible {
      outline: 2px solid var(--chef-orange);
      outline-offset: 2px;
    }
  `,
})
export class WeatherComponent implements OnInit {
  /** Show the song-for-the-weather button. */
  @Input() suggest = false;

  private weatherService = inject(WeatherService);
  readonly player = inject(PlayerService);
  readonly weather = this.weatherService.current;
  readonly pairing = computed(() => {
    const w = this.weather();
    return w ? pairTrack(w) : null;
  });
  readonly mapUrl = MAP_URL;

  ngOnInit() {
    this.weatherService.load();
  }
}
