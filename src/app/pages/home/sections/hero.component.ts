import { AfterViewInit, Component, ElementRef, Input, OnDestroy, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ChefLogoComponent } from '../../../music/chef-logo.component';
import { PlayerService } from '../../../music/player.service';
import { FEATURED_TRACK_ID, TRACKS } from '../../../music/tracks';
import { countdown, downloadShowIcs, longDate } from '../../../services/show-calendar';
import { Show, ShowsService, isPastShow } from '../../../services/shows.service';
import { venueAddress } from '../../../services/venues';
import { WeatherComponent } from '../../../weather/weather.component';

export const INSTAGRAM_URL = 'https://instagram.com/bandcalledchef';

/**
 * First screen: the logo and the play button, with Chicago weather in the
 * corner and the next show in a poster strip along the bottom.
 */
@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [ChefLogoComponent, WeatherComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroSectionComponent implements AfterViewInit, OnDestroy {
  /** Smaller logo spread on phones. */
  @Input() isMobile = false;

  readonly player = inject(PlayerService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private stopFrames?: () => void;
  private glow = 0;
  private readonly featured = TRACKS.find((t) => t.id === FEATURED_TRACK_ID)!;
  readonly instagramUrl = INSTAGRAM_URL;

  private readonly shows = toSignal(inject(ShowsService).shows$);

  /** undefined while loading, null when nothing is booked. */
  readonly next = toSignal(
    inject(ShowsService).shows$.pipe(map((shows) => shows.find((s) => !isPastShow(s)) ?? null))
  );

  readonly longDate = longDate;
  readonly countdown = countdown;

  /**
   * Feed the music's energy and kick into CSS variables so the sunburst
   * swells and brightens with the song. Runs outside change detection.
   */
  ngAfterViewInit() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const style = this.host.nativeElement.style;
    this.stopFrames = this.player.onFrame(({ energy, kick }) => {
      const target = Math.min(1, energy * 3 + kick * 0.6);
      this.glow += (target - this.glow) * 0.2;
      style.setProperty('--energy', this.glow.toFixed(3));
    });
  }

  ngOnDestroy() {
    this.stopFrames?.();
  }

  /** Start with the featured single, then pause/resume whatever is playing. */
  heroPlay() {
    const current = this.player.current();
    if (current) this.player.toggle(current);
    else this.player.play(this.featured);
  }

  hasTickets(show: Show): boolean {
    return !show.atDoor && show.ticketsAvailable && !!show.ticketUrl?.trim();
  }

  ticketHref(show: Show): string {
    const url = show.ticketUrl.trim();
    return /^https?:\/\//i.test(url) ? url : `https://${url}`;
  }

  /** Venue name with a typographic apostrophe: "Martyrs’". */
  venue(show: Show): string {
    return show.name.replace(/'/g, '’');
  }

  /** Street and city, without the state and zip. '' when unknown. */
  address(show: Show): string {
    const full = show.address?.trim() || venueAddress(show.name, this.shows() ?? []);
    return full.replace(/,\s*[A-Z]{2}(\s+\d{5}(-\d{4})?)?$/, '');
  }

  addToCalendar(show: Show) {
    downloadShowIcs(show, this.shows() ?? [show]);
  }
}
