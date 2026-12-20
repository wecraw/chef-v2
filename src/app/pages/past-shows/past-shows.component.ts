import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { SeoService } from '../../services/seo.service';
import {
  Show,
  ShowsService,
  formatShowDate,
  isPastShow,
} from '../../services/shows.service';

interface YearGroup {
  year: string;
  shows: Show[];
}

/** Archive of shows that have already happened: venue + date, newest first. */
@Component({
  selector: 'app-past-shows',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './past-shows.component.html',
  styleUrl: './past-shows.component.scss',
})
export class PastShowsComponent {
  private showsService = inject(ShowsService);
  readonly isAdmin$ = inject(AuthService).isAdmin$;

  constructor() {
    inject(SeoService).setPage(
      '/past-shows',
      'Every show C.H.E.F. has played, from Chicago venues like Schubas, Lincoln Hall and Martyrs\'. See the archive and catch the next one.'
    );
  }
  readonly formatShowDate = formatShowDate;

  readonly years$ = this.showsService.shows$.pipe(
    map((shows) => {
      const past = shows.filter(isPastShow).sort((a, b) => b.date.localeCompare(a.date));
      const groups: YearGroup[] = [];
      for (const show of past) {
        const year = show.date.slice(0, 4);
        let group = groups[groups.length - 1];
        if (!group || group.year !== year) {
          group = { year, shows: [] };
          groups.push(group);
        }
        group.shows.push(show);
      }
      return groups;
    })
  );

  async deleteShow(show: Show) {
    if (!show.id || !confirm(`Delete "${show.name}" (${formatShowDate(show.date)})?`)) return;
    try {
      await this.showsService.deleteShow(show.id);
    } catch (e: any) {
      alert(e?.message ?? 'Failed to delete show.');
    }
  }
}
