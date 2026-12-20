import { Component, HostListener, ElementRef, ViewChild, inject } from '@angular/core';
import { MarqueeFullscreenComponent } from './marquee-fullscreen/marquee-fullscreen.component';
import { MarqueeComponent } from './marquee/marquee.component';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgTiltModule } from '@geometricpanda/angular-tilt';
import { chefNames } from './chefNames';
import { WeatherComponent } from './weather/weather.component';
import { AuthService } from './services/auth.service';
import { Show, ShowsService } from './services/shows.service';
import { combineLatest, map } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    MarqueeFullscreenComponent,
    CommonModule,
    FormsModule,
    NgTiltModule,
    WeatherComponent,
    MarqueeComponent,
  ],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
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
  /**
   * Shows to list. Visitors only see today's and future shows; admins also
   * see past ones (marked as past) so they can tidy them up.
   */
  readonly shows$ = combineLatest([
    this.showsService.shows$,
    this.isAdmin$,
  ]).pipe(
    map(([shows, isAdmin]) =>
      isAdmin ? shows : shows.filter((s) => !this.isPast(s))
    )
  );

  /** Editor modal state for adding/editing a show. */
  editorOpen = false;
  editorSaving = false;
  editorError = '';
  draft: Show = this.emptyDraft();

  @ViewChild('socialIcons') socialIconsElement!: ElementRef;

  ngOnInit() {
    this.checkIfMobile();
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

  /** True if the show's date (YYYY-MM-DD) is before today, in local time. */
  isPast(show: Show): boolean {
    if (!show.date) return false;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    return show.date < today;
  }

  /** Format an ISO date string (YYYY-MM-DD) as M/D/YY without timezone drift. */
  formatShowDate(iso: string): string {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length !== 3) return iso;
    const [y, m, d] = parts;
    return `${+m}/${+d}/${y.slice(2)}`;
  }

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
