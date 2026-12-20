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
    <!-- A 70s hi-fi receiver: walnut cheeks, brushed faceplate, split-flap readout -->
    <div class="receiver">
      <div class="faceplate">
        <div class="plate-head" aria-hidden="true">
          <span class="brand">C.H.E.F.</span>
          <span class="model">Backronym tuner<span class="model-no"> · Model 2022</span></span>
          <span class="lamp" [class.on]="spinning"></span>
        </div>

        <div class="readout" aria-hidden="true">
          @for (reel of reels; track reel.letter) {
            <div class="reel-row">
              <span class="initial">{{ reel.letter }}</span>
              <span class="window">
                <span class="strip" #strip>
                  @for (word of reel.strip; track $index) {
                    <span class="word">
                      @for (ch of tail(word); track $index) {
                        <span class="flap">{{ ch }}</span>
                      }
                    </span>
                  }
                </span>
              </span>
            </div>
          }
        </div>

        <div class="controls">
          <button type="button" class="key spin" (click)="spin()" [disabled]="spinning">
            <span>Spin</span>
          </button>
          <button type="button" class="key share" (click)="share()" [disabled]="spinning">
            <span>{{ shareLabel }}</span>
          </button>
          <span class="screws" aria-hidden="true"></span>
        </div>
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
      max-width: 600px;
      margin: 0 auto;
      color: var(--chef-ink);
    }
    .eyebrow {
      margin: 0 0 1.1rem;
      font-family: var(--font-text);
      font-size: 0.8rem;
      font-weight: 800;
      font-stretch: 118%;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      text-align: center;
      color: var(--chef-mustard);
    }

    /* Walnut cheeks either side of the faceplate */
    .receiver {
      padding: 0 16px;
      border-radius: 10px;
      background:
        repeating-linear-gradient(
          92deg,
          rgba(0, 0, 0, 0) 0 3px,
          rgba(0, 0, 0, 0.12) 3px 4px,
          rgba(255, 210, 160, 0.05) 4px 7px
        ),
        linear-gradient(180deg, #7a4526, #4e2a17 60%, #3a1f11);
      box-shadow:
        0 30px 50px -24px rgba(0, 0, 0, 0.8),
        inset 0 1px 0 rgba(255, 220, 180, 0.25),
        inset 0 -2px 0 rgba(0, 0, 0, 0.35);
    }

    /* Brushed aluminium */
    .faceplate {
      position: relative;
      padding: 1rem 1.25rem 1.1rem;
      background:
        repeating-linear-gradient(
          90deg,
          rgba(255, 255, 255, 0) 0 1px,
          rgba(255, 255, 255, 0.35) 1px 2px,
          rgba(0, 0, 0, 0.04) 2px 3px
        ),
        linear-gradient(180deg, #e9e4dc, #c9c2b7 55%, #b8b0a4);
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.8),
        inset 0 -1px 0 rgba(0, 0, 0, 0.25),
        0 0 0 1px rgba(0, 0, 0, 0.35);
    }

    .plate-head {
      display: flex;
      align-items: center;
      gap: 0.7rem;
      margin-bottom: 0.8rem;
      font-family: var(--font-text);
      text-transform: uppercase;
      color: #3d3833;
    }
    .brand {
      font-family: var(--font-display);
      font-size: 0.95rem;
      letter-spacing: 0.04em;
    }
    .model {
      flex: 1;
      font-size: 0.625rem;
      font-weight: 700;
      font-stretch: 125%;
      letter-spacing: 0.2em;
      opacity: 0.75;
    }
    @media (max-width: 480px) {
      .model-no { display: none; }
    }
    /* Pilot lamp: glows while the reels turn */
    .lamp {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ffb35c, #a24a00);
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.4);
      opacity: 0.55;
      transition: opacity 0.2s, box-shadow 0.2s;
    }
    .lamp.on {
      opacity: 1;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.4), 0 0 10px 2px rgba(255, 130, 0, 0.8);
    }

    /* Smoked-glass window with the split-flap rows */
    .readout {
      padding: 0.7rem 0.75rem;
      border-radius: 6px;
      background:
        linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 40%),
        #120d14;
      box-shadow:
        inset 0 3px 10px rgba(0, 0, 0, 0.8),
        0 1px 0 rgba(255, 255, 255, 0.6);
    }
    .reel-row {
      --h: 1.1em;
      display: flex;
      align-items: center;
      gap: 0.18em;
      padding: 0.09em 0;
      font-family: var(--font-display);
      font-size: 2.1rem;
    }
    /* The fixed letter: an orange flap */
    .initial,
    .flap {
      position: relative;
      display: inline-grid;
      place-items: center;
      width: 0.9em;
      height: var(--h);
      border-radius: 3px;
      font-size: 0.8em;
      line-height: 1;
      text-transform: uppercase;
      box-shadow: inset 0 -1px 0 rgba(0, 0, 0, 0.5);
    }
    .initial {
      flex: none;
      background: linear-gradient(180deg, #ff9a2e 0 50%, var(--chef-orange) 50%);
      color: var(--chef-black);
    }
    .flap {
      background: linear-gradient(180deg, #2c2430 0 50%, #241d28 50%);
      color: var(--chef-cream);
    }
    /* The split across the middle of every flap */
    .initial::after,
    .flap::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      top: 50%;
      height: 1px;
      background: rgba(0, 0, 0, 0.6);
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
      display: flex;
      gap: 2px;
      height: var(--h);
      white-space: nowrap;
    }

    /* Piano-key buttons */
    .controls {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      margin-top: 1rem;
    }
    .key {
      position: relative;
      min-height: 46px;
      padding: 0 1.4rem;
      border: none;
      border-radius: 4px 4px 7px 7px;
      font-family: var(--font-text);
      font-size: 0.8125rem;
      font-weight: 800;
      font-stretch: 120%;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      cursor: pointer;
      background: linear-gradient(180deg, #fbf6ee, #e2d9cc);
      color: #2d2823;
      box-shadow:
        0 5px 0 #8f867a,
        0 7px 10px rgba(0, 0, 0, 0.35),
        inset 0 1px 0 #fff;
      transition: transform 0.08s, box-shadow 0.08s;
    }
    .key.spin {
      flex: 1;
      background: linear-gradient(180deg, #ff9a2e, var(--chef-orange));
      color: var(--chef-black);
      box-shadow:
        0 5px 0 #a24a00,
        0 7px 10px rgba(0, 0, 0, 0.35),
        inset 0 1px 0 rgba(255, 255, 255, 0.5);
    }
    .key:active:not(:disabled),
    .key:disabled {
      transform: translateY(4px);
      box-shadow:
        0 1px 0 #8f867a,
        0 2px 4px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 #fff;
    }
    .key.spin:active:not(:disabled),
    .key.spin:disabled {
      box-shadow:
        0 1px 0 #a24a00,
        0 2px 4px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.5);
    }
    .key:disabled {
      cursor: default;
    }
    .key:focus-visible {
      outline: 3px solid var(--chef-ink);
      outline-offset: 3px;
    }
    /* Two screw heads at the corner of the plate */
    .screws {
      width: 34px;
      height: 12px;
      background:
        radial-gradient(circle at 6px 6px, #8a847b 0 3px, #5b564f 3.5px, transparent 4.5px),
        radial-gradient(circle at 28px 6px, #8a847b 0 3px, #5b564f 3.5px, transparent 4.5px);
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
      .receiver {
        padding: 0 10px;
      }
      .faceplate {
        padding: 0.85rem 0.8rem 0.95rem;
      }
      .model {
        letter-spacing: 0.12em;
      }
      .readout {
        padding: 0.55rem 0.5rem;
      }
      .reel-row {
        font-size: 1.45rem;
      }
      .word {
        gap: 1px;
      }
      .screws {
        display: none;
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

  /** A word's letters after the first, one per flap. */
  tail(word: string): string[] {
    return [...word.slice(1)];
  }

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
