import { Component, HostListener, ElementRef, ViewChild, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MarqueeFullscreenComponent } from '../../marquee-fullscreen/marquee-fullscreen.component';
import { MarqueeComponent } from '../../marquee/marquee.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgTiltModule } from '@geometricpanda/angular-tilt';
import { chefNames } from '../../chefNames';
import { WeatherComponent } from '../../weather/weather.component';
import { AuthService } from '../../services/auth.service';
import { SeoService } from '../../services/seo.service';
import { RouterLink } from '@angular/router';
import {
  Show,
  ShowsService,
  formatShowDate,
  isPastShow,
} from '../../services/shows.service';
import { map } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    MarqueeFullscreenComponent,
    CommonModule,
    FormsModule,
    NgTiltModule,
    WeatherComponent,
    MarqueeComponent,
    RouterLink,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  private authService = inject(AuthService);
  private showsService = inject(ShowsService);

  chefNames = chefNames;
  title = 'chef-frontend';
  showHeader = false;
  firstLoad = true;
  isMobileMenuOpen = false;
  isMobile = false;
  isSocialIconsFaded = false;

  // --- Auth / admin state ---
  readonly user$ = this.authService.user$;
  readonly isAdmin$ = this.authService.isAdmin$;
  /** Upcoming shows only; past ones live on the /past-shows page. */
  readonly shows$ = this.showsService.shows$.pipe(
    map((shows) => shows.filter((s) => !isPastShow(s)))
  );
  /** Past shows, newest first, for the admin-only drawer under "Add show". */
  readonly pastShows$ = this.showsService.shows$.pipe(
    map((shows) => shows.filter((s) => isPastShow(s)).reverse())
  );

  private document = inject(DOCUMENT);

  constructor() {
    // Restore the home page's tags (index.html has the same values) when
    // navigating back from another route.
    inject(SeoService).setPage(
      '/',
      'C.H.E.F. is a Chicago band cooking up funk, psychedelia, blues, hip hop, jazz and more. Stream the music and catch the next live show.'
    );

    // Publish upcoming shows as schema.org events so Google can list them.
    this.shows$
      .pipe(takeUntilDestroyed())
      .subscribe((shows) => this.writeEventsJsonLd(shows));
  }

  /** Editor modal state for adding/editing a show. */
  editorOpen = false;
  editorSaving = false;
  editorError = '';
  draft: Show = this.emptyDraft();

  @ViewChild('socialIcons') socialIconsElement!: ElementRef;

  ngOnInit() {
    this.checkIfMobile();
  }

  ngOnDestroy() {
    // Event data describes the home page only; drop it when navigating away.
    this.document.getElementById('shows-jsonld')?.remove();
  }

  // --- Admin lock / auth handlers ---
  async onLockClick(isSignedIn: boolean | null) {
    if (isSignedIn) {
      await this.authService.logout();
    } else {
      try {
        await this.authService.loginWithGoogle();
      } catch {
        // user closed the popup or auth failed; nothing to do
      }
    }
  }

  // --- Show CRUD UI ---
  private emptyDraft(): Show {
    return { name: '', date: '', ticketUrl: '', ticketsAvailable: false, atDoor: false };
  }

  openAddShow() {
    this.draft = this.emptyDraft();
    this.editorError = '';
    this.editorOpen = true;
  }

  openEditShow(show: Show) {
    this.draft = { ...show };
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
   * Write (or replace) a JSON-LD <script> in <head> describing upcoming shows
   * as schema.org MusicEvents. Shows without an address still get an entry,
   * but Google needs an address to show them in event results.
   */
  private writeEventsJsonLd(shows: Show[]) {
    const id = 'shows-jsonld';
    this.document.getElementById(id)?.remove();
    if (!shows.length) return;

    const events = shows.map((show) => {
      const ticketUrl =
        !show.atDoor && show.ticketsAvailable && show.ticketUrl
          ? this.normalizeUrl(show.ticketUrl)
          : '';
      return {
        '@context': 'https://schema.org',
        '@type': 'MusicEvent',
        name: `C.H.E.F. at ${show.name}`,
        startDate: show.date,
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: {
          '@type': 'Place',
          name: show.name,
          ...(show.address ? { address: show.address } : {}),
        },
        performer: {
          '@type': 'MusicGroup',
          name: 'C.H.E.F.',
          url: 'https://bandcalledchef.com/',
        },
        image: ['https://bandcalledchef.com/assets/images/og-image.jpg'],
        ...(ticketUrl
          ? {
              offers: {
                '@type': 'Offer',
                url: ticketUrl,
                availability: 'https://schema.org/InStock',
              },
            }
          : {}),
      };
    });

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    // Escape '<' so a show name can't close the <script> tag early.
    script.textContent = JSON.stringify(events).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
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

  readonly formatShowDate = formatShowDate;

  @HostListener('window:resize', ['$event'])
  onResize(event: any) {
    this.checkIfMobile();
  }

  checkIfMobile() {
    this.isMobile = window.innerWidth <= 768;
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  scrollToSection(sectionId: string) {
    const element = document.querySelector('#' + sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (this.isMobile) {
        this.isMobileMenuOpen = false;
      }
    }
  }

  @HostListener('window:scroll', ['$event'])
  onWindowScroll() {
    // header fade logic
    const marquee = document.getElementById('marquee-fullscreen');
    if (marquee) {
      const rect = marquee.getBoundingClientRect();
      // The element is considered in the viewport if its top is less than the viewport height
      // and its bottom is greater than 0 (i.e. at least partially visible)
      const isInViewport = rect.top < window.innerHeight && rect.bottom > 0;

      // Update showHeader based on whether the marquee is visible.
      // For example, you might want to hide the header when the marquee is visible:
      this.showHeader = !isInViewport;

      if (this.showHeader) {
        this.firstLoad = false;
      }
    }
    // social icons fade logic
    const scrollPosition = window.scrollY + window.innerHeight;
    const documentHeight = document.documentElement.scrollHeight;
    this.isSocialIconsFaded = scrollPosition + 50 > documentHeight;
  }
}
