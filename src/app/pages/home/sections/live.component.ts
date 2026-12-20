import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { countdown, downloadShowIcs, marqueeDate } from '../../../services/show-calendar';
import { Show, ShowsService, formatShowDate, isPastShow } from '../../../services/shows.service';
import { venueAddress } from '../../../services/venues';

/** Upcoming shows, plus the admin-only show editor. */
@Component({
  selector: 'app-live-section',
  standalone: true,
  imports: [AsyncPipe, FormsModule, RouterLink],
  templateUrl: './live.component.html',
  styleUrl: './live.component.scss',
})
export class LiveSectionComponent {
  private authService = inject(AuthService);
  private showsService = inject(ShowsService);

  readonly isAdmin$ = this.authService.isAdmin$;
  /** Upcoming shows only; past ones live on the /past-shows page. */
  readonly shows$ = this.showsService.shows$.pipe(
    map((shows) => shows.filter((s) => !isPastShow(s)))
  );
  /** Past shows, newest first, for the admin-only drawer under "Add show". */
  readonly pastShows$ = this.showsService.shows$.pipe(
    map((shows) => shows.filter((s) => isPastShow(s)).reverse())
  );
  /** Every show, past and upcoming; used to reuse venue addresses. */
  private readonly allShows = toSignal(this.showsService.shows$, { initialValue: [] as Show[] });

  readonly marqueeDate = marqueeDate;
  readonly countdown = countdown;
  readonly formatShowDate = formatShowDate;

  address(show: Show): string {
    return show.address?.trim() || venueAddress(show.name, this.allShows());
  }

  /** Address as written in the book: "3855 N Lincoln Ave, Chicago, IL", no ZIP. */
  shortAddress(show: Show): string {
    return this.address(show).replace(/\s+\d{5}(-\d{4})?$/, '');
  }

  hasTickets(show: Show): boolean {
    return !show.atDoor && show.ticketsAvailable && !!show.ticketUrl?.trim();
  }

  addToCalendar(show: Show) {
    downloadShowIcs(show, this.allShows());
  }

  // --- Show editor (admins only) ---
  editorOpen = false;
  editorSaving = false;
  editorError = '';
  draft: Show = this.emptyDraft();

  private emptyDraft(): Show {
    return { name: '', date: '', ticketUrl: '', ticketsAvailable: false, atDoor: false };
  }

  /** Pre-fill the editor's address from the venue list when it's empty. */
  fillVenueAddress() {
    if (!this.draft.address?.trim()) {
      this.draft.address = venueAddress(this.draft.name, this.allShows());
    }
  }

  openAddShow() {
    this.draft = this.emptyDraft();
    this.editorError = '';
    this.editorOpen = true;
  }

  openEditShow(show: Show) {
    this.draft = { ...show };
    this.fillVenueAddress();
    this.editorError = '';
    this.editorOpen = true;
  }

  closeEditor() {
    this.editorOpen = false;
  }

  async saveShow() {
    if (!this.draft.name.trim() || !this.draft.date) {
      this.editorError = 'Name and date are required.';
      return;
    }
    this.editorSaving = true;
    this.editorError = '';
    try {
      const { id, ...data } = this.draft;
      data.name = data.name.trim();
      data.ticketUrl = this.normalizeUrl(data.ticketUrl);
      data.address = (data.address ?? '').trim();
      // Firestore rejects undefined; store null when no valid price was entered.
      const price = Number(data.price);
      data.price =
        data.price === null || data.price === undefined || (data.price as unknown) === '' ||
        !Number.isFinite(price) || price < 0
          ? null
          : price;
      if (id) {
        await this.showsService.updateShow(id, data);
      } else {
        await this.showsService.addShow(data);
      }
      this.editorOpen = false;
    } catch (e: any) {
      this.editorError = e?.message ?? 'Failed to save show.';
    } finally {
      this.editorSaving = false;
    }
  }

  async deleteShow(show: Show) {
    if (!show.id) return;
    if (!confirm(`Delete show "${show.name}"?`)) return;
    try {
      await this.showsService.deleteShow(show.id);
    } catch (e: any) {
      alert(e?.message ?? 'Failed to delete show.');
    }
  }

  /**
   * Ensure a ticket URL is absolute. A value like "www.google.com" (no scheme)
   * would otherwise be treated as a path relative to the current site.
   */
  normalizeUrl(url: string): string {
    const trimmed = (url || '').trim();
    if (!trimmed) return '';
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }
}
