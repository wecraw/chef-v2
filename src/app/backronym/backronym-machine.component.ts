import { ChangeDetectorRef, Component, ElementRef, QueryList, ViewChildren, inject } from '@angular/core';
import { chefNames } from '../chefNames';

const LETTERS = ['C', 'H', 'E', 'F'] as const;

/** The four lines from the About section count as official too. */
const ABOUT_LINES = [
  'Coupla’ Homies Exchanging Frequencies',
  'Chicago Homegrown Established Funk',
  'Causing Healthy Enjoyable Feelings',
  'Constructing High Energy Fun',
];

/**
 * Pull the C, H, E and F words out of a name, skipping filler words, so
 * "Clothing Homeless, Elders, and Families" gives Clothing/Homeless/Elders/Families.
 */
function chefWords(name: string): string[] | null {
  const words: string[] = [];
  for (const word of name.replace(/,/g, '').split(/\s+/)) {
    if (words.length < 4 && word[0]?.toUpperCase() === LETTERS[words.length]) words.push(word);
  }
  return words.length === 4 ? words : null;
}

const OFFICIAL = [...chefNames, ...ABOUT_LINES]
  .map(chefWords)
  .filter((w): w is string[] => w !== null);
const POOLS = LETTERS.map((_, i) => [...new Set(OFFICIAL.map((w) => w[i]))]);

/** How often a spin lands on one of the band's own lines, all four words. */
const JACKPOT_CHANCE = 0.1;

interface Reel {
  letter: string;
  word: string;
  /** Words the reel scrolls through on a spin; the last one is where it stops. */
  strip: string[];
}

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * A four-reel slot machine for what C.H.E.F. stands for, built from the
 * band's own list in chefNames.ts. Every so often it lands on one of the
 * band's own lines.
 * Runs entirely in the browser.
 */
@Component({
  selector: 'app-backronym-machine',
  standalone: true,
  template: `
    <p class="eyebrow">What does C.H.E.F. stand for?</p>
    <div class="machine">
      <div class="reels" aria-hidden="true">
        @for (reel of reels; track reel.letter) {
          <div class="reel-row">
            <span class="initial">{{ reel.letter }}</span>
            <span class="window">
              <span class="strip" #strip>
                @for (word of reel.strip; track $index) {
                  <span class="word">{{ word.slice(1) }}</span>
                }
              </span>
            </span>
          </div>
        }
      </div>

      <div class="actions">
        <button type="button" class="spin" (click)="spin()" [disabled]="spinning">
          Spin
        </button>
        <button type="button" class="share" (click)="share()" [disabled]="spinning">
          {{ shareLabel }}
        </button>
      </div>

      <p class="sr-only" aria-live="polite">
        @if (!spinning) {
          C.H.E.F.: {{ phrase }}.
        }
      </p>
    </div>
  `,
  styles: `
    :host {
      display: block;
      max-width: 560px;
      margin: 0 auto;
      font-family: var(--font-display);
      color: var(--chef-white);
    }
    /* Reels stay in the display face; everything around them is text. */
    .eyebrow,
    .spin,
    .share {
      font-family: var(--font-text);
      font-weight: 800;
      font-stretch: 110%;
    }
    .eyebrow {
      margin: 0 0 1rem;
      font-size: 0.8rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      text-align: center;
      opacity: 0.7;
    }
    .machine {
      background: var(--chef-black);
      border: 2px solid var(--chef-white);
      box-shadow: 6px 6px 0 var(--chef-orange);
      padding: 1.25rem;
    }
    button {
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    button:focus-visible {
      outline: 2px solid var(--chef-orange);
      outline-offset: 3px;
    }
    .reel-row {
      --h: 1.3em;
      display: flex;
      align-items: center;
      gap: 0.14em;
      padding: 0.12em 0;
      font-size: 2.1rem;
    }
    .initial {
      flex: none;
      display: grid;
      place-items: center;
      width: var(--h);
      height: var(--h);
      background: var(--chef-white);
      color: var(--chef-black);
      line-height: 1;
    }
    .window {
      flex: 1;
      min-width: 0;
      height: var(--h);
      overflow: hidden;
    }
    .strip {
      display: flex;
      flex-direction: column;
    }
    .word {
      flex: none;
      height: var(--h);
      line-height: var(--h);
      white-space: nowrap;
    }
    .actions {
      display: flex;
      gap: 0.75rem;
      margin-top: 1.1rem;
    }
    .spin,
    .share {
      padding: 0.75rem 1.25rem;
      border: 2px solid var(--chef-white);
      font-size: 1rem;
      transition: background-color 0.15s, color 0.15s, transform 0.1s;
    }
    .spin {
      flex: 1;
      background: var(--chef-orange);
      border-color: var(--chef-orange);
      color: var(--chef-black);
    }
    .spin:hover:not(:disabled) {
      background: var(--chef-white);
      border-color: var(--chef-white);
    }
    .share {
      background: transparent;
      min-width: 7.5em;
    }
    .share:hover:not(:disabled) {
      background: var(--chef-white);
      color: var(--chef-black);
    }
    .spin:active:not(:disabled),
    .share:active:not(:disabled) {
      transform: translate(1px, 1px);
    }
    button:disabled {
      cursor: default;
      opacity: 0.55;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    @media (max-width: 576px) {
      .machine {
        padding: 1rem 0.9rem;
        box-shadow: 4px 4px 0 var(--chef-orange);
      }
      .reel-row {
        font-size: 1.45rem;
      }
    }
  `,
})
export class BackronymMachineComponent {
  private cdr = inject(ChangeDetectorRef);

  @ViewChildren('strip') private strips!: QueryList<ElementRef<HTMLElement>>;

  reels: Reel[] = chefWords('Chicago Homegrown Established Funk')!.map((word, i) => ({
    letter: LETTERS[i],
    word,
    strip: [word],
  }));
  spinning = false;
  /** Phones get the share sheet; elsewhere this copies the line. */
  private readonly defaultShareLabel = typeof navigator !== 'undefined' && 'share' in navigator ? 'Share' : 'Copy';
  shareLabel = this.defaultShareLabel;

  get phrase() {
    return this.reels.map((r) => r.word).join(' ');
  }

  async spin() {
    if (this.spinning) return;
    this.spinning = true;
    this.shareLabel = this.defaultShareLabel;

    const targets =
      Math.random() < JACKPOT_CHANCE
        ? pick(OFFICIAL)
        : this.reels.map((r, i) => {
            let word = pick(POOLS[i]);
            while (word === r.word && POOLS[i].length > 1) word = pick(POOLS[i]);
            return word;
          });

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      // Fill each spinning reel with a run of words ending on its target.
      // Later reels run longer so they stop one after another.
      this.reels.forEach((r, i) => {
        const run = Array.from({ length: 12 + i * 5 }, () => pick(POOLS[i]));
        r.strip = [r.word, ...run, targets[i]];
      });
      this.cdr.detectChanges();

      const strips = this.strips.toArray();
      const animations = this.reels.map((r, i) => {
        const end = ((r.strip.length - 1) / r.strip.length) * 100;
        return strips[i].nativeElement.animate(
            [{ transform: 'translateY(0)' }, { transform: `translateY(-${end}%)` }],
            {
              duration: 1000 + i * 380,
              // Overshoots a touch, so each reel settles with a small bounce.
              easing: 'cubic-bezier(0.15, 0.75, 0.3, 1.08)',
              fill: 'forwards',
            }
          );
      });
      await Promise.all(animations.map((a) => a.finished));

      // Collapse each strip to its final word, and drop the animation in the
      // same task so the swap never paints.
      this.reels.forEach((r, i) => (r.word = targets[i]));
      this.reels.forEach((r) => (r.strip = [r.word]));
      this.cdr.detectChanges();
      animations.forEach((a) => a.cancel());
    } else {
      this.reels.forEach((r, i) => {
        r.word = targets[i];
        r.strip = [r.word];
      });
    }

    this.spinning = false;
  }

  async share() {
    const text = `C.H.E.F. = ${this.phrase}`;
    try {
      if (navigator.share) {
        await navigator.share({ text, url: 'https://bandcalledchef.com/' });
        return;
      }
      await navigator.clipboard.writeText(`${text} · bandcalledchef.com`);
      this.shareLabel = 'Copied!';
    } catch (err: any) {
      // Closing the share sheet is not an error worth showing.
      if (err?.name !== 'AbortError') this.shareLabel = "Couldn't copy";
    }
  }
}
