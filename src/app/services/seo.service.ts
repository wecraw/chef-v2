import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta } from '@angular/platform-browser';

const SITE = 'https://bandcalledchef.com';

/**
 * Per-page SEO tags. index.html ships the home page's values; each routed page
 * calls setPage() so its description, og:url and canonical URL match it.
 * (The <title> is set by the router from each route's `title`.)
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  setPage(path: string, description: string) {
    const url = `${SITE}${path}`;
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });

    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }
}
