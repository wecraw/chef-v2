import { Component, Input, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { ChefLogoComponent } from '../../../music/chef-logo.component';
import { PlayerService } from '../../../music/player.service';
import { FEATURED_TRACK_ID, TRACKS } from '../../../music/tracks';
import { countdown, downloadShowIcs, marqueeDate } from '../../../services/show-calendar';
import { Show, ShowsService, isPastShow } from '../../../services/shows.service';
import { WeatherComponent } from '../../../weather/weather.component';

export const INSTAGRAM_URL = 'https://instagram.com/bandcalledchef';

/**
 * First screen: the logo, the play button and the next show on a marquee
 * card, with Chicago weather and a song for it in the corner.
 */
@Component({
  selector: 'app-hero-section',
  standalone: true,
  imports: [ChefLogoComponent, WeatherComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroSectionComponent {
  /** Smaller logo spread on phones. */
  @Input() isMobile = false;

  readonly player = inject(PlayerService);
  private readonly featured = TRACKS.find((t) => t.id === FEATURED_TRACK_ID)!;
  readonly instagramUrl = INSTAGRAM_URL;

  private readonly shows = toSignal(inject(ShowsService).shows$);

  /** undefined while loading, null when nothing is booked. */
  readonly next = toSignal(
    inject(ShowsService).shows$.pipe(map((shows) => shows.find((s) => !isPastShow(s)) ?? null))
  );

  /** "FRI JAN 8" */
  dateLabel(iso: string): string {
    const d = marqueeDate(iso);
    return `${d.day} ${d.month} ${d.date}`;
  }
  readonly countdown = countdown;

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

  addToCalendar(show: Show) {
    downloadShowIcs(show, this.shows() ?? [show]);
  }
}
