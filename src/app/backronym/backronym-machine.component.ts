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

/** Said under a result that isn't one of the band's own. */
const UNOFFICIAL = [
  'Unofficial. Still accurate.',
  'Pending band approval.',
  'The band can neither confirm nor deny.',
  'Close enough.',
  'Certified homegrown.',
];
const JACKPOT_CHANCE = 0.1;

interface Reel {
  letter: string;
  word: string;
  locked: boolean;
  /** Words the reel scrolls through on a spin; the last one is where it stops. */
  strip: string[];
}

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * A four-reel slot machine for what C.H.E.F. stands for, built from the
 * band's own list in chefNames.ts. Tap a letter to lock its word, spin the
 * rest. Every so often it lands on one of the band's official ones.
 * Runs entirely in the browser.
 */
@Component({
  selector: 'app-backronym-machine',
  standalone: true,
  template: `
    <p class="eyebrow">What does C.H.E.F. stand for?</p>
    <div class="machine" [class.jackpot]="official && !spinning">
      <div class="reels">
        @for (reel of reels; track reel.letter; let i = $index) {
          <button
            type="button"
            class="reel-row"
            [class.locked]="reel.locked"
            [attr.aria-pressed]="reel.locked"
            [attr.aria-label]="'Lock ' + reel.word"
            (click)="toggleLock(i)"
          >
            <span class="initial" aria-hidden="true">{{ reel.letter }}</span>
            <span class="window" aria-hidden="true">
              <span class="strip" #strip>
                @for (word of reel.strip; track $index) {
                  <span class="word">{{ word.slice(1) }}</span>
                }
              </span>
            </span>
            <svg class="lock" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path [attr.d]="reel.locked ? 'M8 11V7.5a4 4 0 0 1 8 0V11' : 'M8 11V7.5a4 4 0 0 1 7.8-1.2'" />
            </svg>
          </button>
        }
      </div>

      <div class="actions">
        <button type="button" class="spin" (click)="spin()" [disabled]="spinning || allLocked">
          {{ allLocked ? 'All locked' : 'Spin' }}
        </button>
        <button type="button" class="share" (click)="share()" [disabled]="spinning">
          {{ shareLabel }}
        </button>
      </div>

      <p class="verdict" [class.official]="official" aria-live="polite">
        @if (!spinning) {
          <span class="sr-only">C.H.E.F.: {{ phrase }}. </span>
          {{ verdict }}
        }
      </p>
    </div>
    <p class="hint">Tap a letter to keep its word.</p>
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
    .verdict,
    .hint,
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
      padding: 1.25rem 1.25rem 1rem;
      transition: box-shadow 0.3s;
    }
    .machine.jackpot {
      box-shadow: 6px 6px 0 var(--chef-white), 0 0 0 4px var(--chef-orange);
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
      width: 100%;
      padding: 0.12em 0;
      background: none;
      border: none;
      font-size: 2.1rem;
      text-align: left;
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
      transition: background-color 0.15s;
    }
    .locked .initial {
      background: var(--chef-orange);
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
    .lock {
      flex: none;
      width: 0.6em;
      height: 0.6em;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.2;
      stroke-linecap: round;
      opacity: 0;
      transition: opacity 0.15s;
    }
    .reel-row:hover .lock,
    .reel-row:focus-visible .lock {
      opacity: 0.45;
    }
    .locked .lock {
      opacity: 1;
      color: var(--chef-orange);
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
    .verdict {
      min-height: 1.3em;
      margin: 0.9rem 0 0;
      font-size: 0.85rem;
      text-align: center;
      opacity: 0.75;
    }
    .verdict.official {
      color: var(--chef-orange);
      opacity: 1;
      animation: pop 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.4);
    }
    @keyframes pop {
      from {
        transform: scale(0.6);
      }
      to {
        transform: scale(1);
      }
    }
    .hint {
      margin: 0.9rem 0 0;
      font-size: 0.72rem;
      text-align: center;
      opacity: 0.5;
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
        padding: 1rem 0.9rem 0.85rem;
        box-shadow: 4px 4px 0 var(--chef-orange);
      }
      .reel-row {
        font-size: 1.45rem;
      }
      .lock {
        opacity: 0.25;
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
    locked: false,
    strip: [word],
  }));
  spinning = false;
  official = true;
  verdict = '★ Official C.H.E.F. ★';
  /** Phones get the share sheet; elsewhere this copies the line. */
  private readonly defaultShareLabel = typeof navigator !== 'undefined' && 'share' in navigator ? 'Share' : 'Copy';
  shareLabel = this.defaultShareLabel;

  get allLocked() {
    return this.reels.every((r) => r.locked);
  }

  get phrase() {
    return this.reels.map((r) => r.word).join(' ');
  }

  toggleLock(i: number) {
    if (this.spinning) return;
    this.reels[i].locked = !this.reels[i].locked;
  }

  async spin() {
    if (this.spinning || this.allLocked) return;
    this.spinning = true;
    this.shareLabel = this.defaultShareLabel;

    const noneLocked = this.reels.every((r) => !r.locked);
    const targets =
      noneLocked && Math.random() < JACKPOT_CHANCE
        ? pick(OFFICIAL)
        : this.reels.map((r, i) => {
            if (r.locked) return r.word;
            let word = pick(POOLS[i]);
            while (word === r.word && POOLS[i].length > 1) word = pick(POOLS[i]);
            return word;
          });

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduceMotion) {
      // Fill each spinning reel with a run of words ending on its target.
      // Later reels run longer so they stop one after another.
      this.reels.forEach((r, i) => {
        if (r.locked) return;
        const run = Array.from({ length: 12 + i * 5 }, () => pick(POOLS[i]));
        r.strip = [r.word, ...run, targets[i]];
      });
      this.cdr.detectChanges();

      const strips = this.strips.toArray();
      const animations = this.reels.flatMap((r, i) => {
        if (r.locked) return [];
        const end = ((r.strip.length - 1) / r.strip.length) * 100;
        return [
          strips[i].nativeElement.animate(
            [{ transform: 'translateY(0)' }, { transform: `translateY(-${end}%)` }],
            {
              duration: 1000 + i * 380,
              // Overshoots a touch, so each reel settles with a small bounce.
              easing: 'cubic-bezier(0.15, 0.75, 0.3, 1.08)',
              fill: 'forwards',
            }
          ),
        ];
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

    const words = this.reels.map((r) => r.word);
    this.official = OFFICIAL.some((o) => o.every((w, i) => w === words[i]));
    this.verdict = this.official ? '★ Official C.H.E.F. ★' : pick(UNOFFICIAL);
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
