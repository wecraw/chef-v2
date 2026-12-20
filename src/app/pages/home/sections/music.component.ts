import { Component, inject } from '@angular/core';
import { PlayButtonComponent } from '../../../music/play-button.component';
import { PlayerService } from '../../../music/player.service';
import { FEATURED_TRACK_ID, TRACKS } from '../../../music/tracks';

/** The newest single on top, then every song as a tracklist grid. */
@Component({
  selector: 'app-music-section',
  standalone: true,
  imports: [PlayButtonComponent],
  templateUrl: './music.component.html',
  styleUrl: './music.component.scss',
})
export class MusicSectionComponent {
  readonly player = inject(PlayerService);
  readonly tracks = TRACKS;
  readonly featured = TRACKS.find((t) => t.id === FEATURED_TRACK_ID)!;
}
