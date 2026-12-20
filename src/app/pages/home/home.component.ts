import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ChefLogoComponent } from '../../music/chef-logo.component';
import { MiniPlayerComponent } from '../../music/mini-player.component';
import { PlayerService } from '../../music/player.service';
import { SeoService } from '../../services/seo.service';
import { buildShowEvents } from '../../services/show-events';
import { ShowsService, isPastShow } from '../../services/shows.service';
import { WeatherComponent } from '../../weather/weather.component';
import { ContactSectionComponent } from './sections/contact.component';
import { HeroSectionComponent } from './sections/hero.component';
import { KitchenSectionComponent } from './sections/kitchen.component';
import { LiveSectionComponent } from './sections/live.component';
import { MusicSectionComponent } from './sections/music.component';
import { SOCIAL_LINKS } from './social-links';

/**
 * The home page shell: header, social rail and the sections in page order.
 * Each section is its own component in ./sections, so reordering the page
 * means moving a tag in home.component.html.
 */
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    ChefLogoComponent,
    MiniPlayerComponent,
    WeatherComponent,
    HeroSectionComponent,
    MusicSectionComponent,
    LiveSectionComponent,
    KitchenSectionComponent,
    ContactSectionComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, OnDestroy {
  private showsService = inject(ShowsService);
  private document = inject(DOCUMENT);
  readonly player = inject(PlayerService);
  readonly socialLinks = SOCIAL_LINKS;

  readonly navItems = [
    { id: 'music', label: 'Music' },
    { id: 'live', label: 'Live' },
    { id: 'kitchen', label: 'Kitchen' },
    { id: 'contact', label: 'Contact' },
  ];

  isMobile = false;
  isMobileMenuOpen = false;
  /** True once the hero has scrolled under the header: the header turns solid. */
  pastHero = false;
  /** Fade the social rail out at the footer, which lists the same links. */
  isSocialIconsFaded = false;

  constructor() {
    // Restore the home page's tags (index.html has the same values) when
    // navigating back from another route.
    inject(SeoService).setPage(
      '/',
      'C.H.E.F. is a Chicago band cooking up funk, psychedelia, blues, hip hop, jazz and more. Stream the music and catch the next live show.'
    );

    // Publish upcoming shows as schema.org events so Google can list them.
    // All shows are passed too, so a venue address entered on any show is reused.
    this.showsService.shows$.pipe(takeUntilDestroyed()).subscribe((all) => {
      this.writeEventsJsonLd(all.filter((s) => !isPastShow(s)), all);
    });
  }

  ngOnInit() {
    this.checkIfMobile();
    this.onWindowScroll();
  }

  ngOnDestroy() {
    // Event data describes the home page only; drop it when navigating away.
    this.document.getElementById('shows-jsonld')?.remove();
  }

  /**
   * Write (or replace) a JSON-LD <script> in <head> describing upcoming shows
   * as schema.org MusicEvents. Shows without an address still get an entry,
   * but Google needs an address to show them in event results.
   */
  private writeEventsJsonLd(shows: Parameters<typeof buildShowEvents>[0], allShows = shows) {
    const id = 'shows-jsonld';
    this.document.getElementById(id)?.remove();
    if (!shows.length) return;

    const script = this.document.createElement('script');
    script.type = 'application/ld+json';
    script.id = id;
    // Escape '<' so a show name can't close the <script> tag early.
    script.textContent = JSON.stringify(buildShowEvents(shows, allShows)).replace(/</g, '\\u003c');
    this.document.head.appendChild(script);
  }

  @HostListener('window:resize')
  checkIfMobile() {
    this.isMobile = window.innerWidth <= 768;
    if (!this.isMobile) this.isMobileMenuOpen = false;
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  scrollToSection(sectionId: string) {
    this.isMobileMenuOpen = false;
    this.document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    const hero = this.document.getElementById('top');
    if (hero) {
      // The header is about 64px tall; go solid just before content reaches it.
      this.pastHero = hero.getBoundingClientRect().bottom <= 72;
    }
    const scrollBottom = window.scrollY + window.innerHeight;
    this.isSocialIconsFaded = scrollBottom + 50 > this.document.documentElement.scrollHeight;
  }
}
