import { Component, OnInit, inject } from '@angular/core';
import { WeatherIconComponent } from './weather-icon.component';
import { WeatherService } from './weather.service';

const MAP_URL = 'https://maps.app.goo.gl/T4NR1CodyRx5JxSu5';

/** "Chicago, IL ☼ 36°", linking to a map. */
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
  `,
})
export class WeatherComponent implements OnInit {
  private weatherService = inject(WeatherService);
  readonly weather = this.weatherService.current;
  readonly mapUrl = MAP_URL;

  ngOnInit() {
    this.weatherService.load();
  }
}
