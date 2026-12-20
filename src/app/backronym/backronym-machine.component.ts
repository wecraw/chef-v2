import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnDestroy,
  QueryList,
  ViewChildren,
  inject,
} from '@angular/core';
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

/**
 * The line the board lands on the first time it comes into view. Keep it
 * in step with og:title in src/index.html, so the board matches the link
 * preview people arrived from.
 */
const FEATURED = chefWords('Chicago Homegrown Established Funk')!;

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
 * The specials board: what C.H.E.F. stands for today, spun from the
 * band's own list in chefNames.ts. Every so often it lands on one of the
 * band's own lines.
 * Runs entirely in the browser.
 */
@Component({
  selector: 'app-backronym-machine',
  standalone: true,
  template: `
    <p class="eyebrow">What does C.H.E.F. stand for?</p>
    <!-- The specials board behind the counter: an oak-framed felt letterboard,
         the C, H, E and F pressed in orange, the rest in white plastic letters. -->
    <div class="board">
      <div class="felt">
        <p class="board-head" aria-hidden="true">
          @for (ch of headLetters; track $index) {
            <span class="ch">{{ ch }}</span>
          }
        </p>

        <div class="menu">
        <div class="rows" aria-hidden="true">
          @for (reel of reels; track reel.letter) {
            <div class="reel-row">
              <span class="ch initial">{{ reel.letter }}</span>
              <span class="window">
                <span class="strip" #strip>
                  @for (word of reel.strip; track $index) {
                    <span class="word">
                      @for (ch of tail(word); track $index) {
                        <span class="ch">{{ ch }}</span>
                      }
                    </span>
                  }
                </span>
              </span>
            </div>
          }
        </div>

        <!-- A note tacked to the felt: tap it to change the board. -->
        <button
          type="button"
          class="note"
          [class.turning]="spinning"
          aria-label="Change what C.H.E.F. stands for"
          [disabled]="spinning"
          (click)="spin()"
        >
          <span class="tack" aria-hidden="true"></span>
          <svg class="refresh" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" />
            <path d="M18.2 3.2v3.9h-3.9" />
          </svg>
        </button>
        </div>

        <p class="board-foot" aria-hidden="true">Served all day · No substitutions</p>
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

    /* Oak frame */
    .board {
      padding: 14px;
      border-radius: 6px;
      background:
        repeating-linear-gradient(
          180deg,
          rgba(0, 0, 0, 0) 0 5px,
          rgba(90, 50, 20, 0.16) 5px 6px,
          rgba(255, 230, 190, 0.06) 6px 11px
        ),
        linear-gradient(135deg, #c99a62, #a8743f 45%, #8a5a2e);
      box-shadow:
        0 30px 50px -24px rgba(0, 0, 0, 0.85),
        inset 0 1px 0 rgba(255, 235, 200, 0.45),
        inset 0 -2px 0 rgba(0, 0, 0, 0.3);
    }

    /* Black ribbed felt; the letters sit in its grooves */
    .felt {
      padding: 1.1rem 1.3rem 0.9rem;
      border-radius: 2px;
      background: repeating-linear-gradient(180deg, #1d1b20 0 7px, #0c0b0e 7px 9px);
      box-shadow: inset 0 4px 12px rgba(0, 0, 0, 0.85), inset 0 0 0 1px rgba(0, 0, 0, 0.6);
    }

    /* Plastic letters: each one pressed in by hand, so none sit quite level */
    .ch {
      display: inline-block;
      color: #f4f1ea;
      text-shadow: 0 2px 2px rgba(0, 0, 0, 0.75);
    }
    .ch:nth-child(3n) {
      translate: 0 1px;
      rotate: -2deg;
    }
    .ch:nth-child(4n + 1) {
      rotate: 1.5deg;
    }
    .ch:nth-child(5n + 2) {
      translate: 0 -1px;
    }

    .board-head,
    .board-foot {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      margin: 0;
      font-family: var(--font-text);
      font-weight: 700;
      font-stretch: 85%;
      text-transform: uppercase;
      text-align: center;
    }
    .board-head {
      gap: 0.08em;
      margin-bottom: 0.6rem;
      font-size: 1.05rem;
      letter-spacing: 0.06em;
    }
    .board-head .ch {
      min-width: 0.35em;
      color: var(--chef-mustard);
    }
    .board-foot {
      margin-top: 0.75rem;
      font-size: 0.75rem;
      letter-spacing: 0.22em;
      color: rgba(244, 241, 234, 0.75);
    }

    /* Fixed width that fits the longest word (12 letters), so the board
       doesn't shift sideways from one spin to the next */
    .rows {
      display: flex;
      flex-direction: column;
      width: min(100%, 9em);
      margin: 0 auto;
      font-size: 2.3rem;
    }
    .reel-row {
      --h: 1.2em;
      display: flex;
      align-items: center;
      gap: 0.06em;
      width: 100%;
      font-family: var(--font-text);
      font-weight: 700;
      font-stretch: 85%;
      font-size: 1em;
      line-height: var(--h);
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .initial {
      flex: none;
      color: var(--chef-orange);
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
      gap: 0.06em;
      height: var(--h);
      white-space: nowrap;
    }

    /* The words plus the note pinned beside them */
    .menu {
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 0.6rem;
    }
    .menu .rows {
      margin: 0;
      width: min(100% - 3.6rem, 9em);
    }

    /* Paper note pinned to the felt, a little crooked */
    .note {
      --size: 3.6rem;
      position: relative;
      flex: none;
      align-self: center;
      display: grid;
      place-items: center;
      width: var(--size);
      height: var(--size);
      padding: 0;
      border: 0;
      border-radius: 1px 2px 3px 1px;
      background:
        linear-gradient(160deg, rgba(255, 255, 255, 0.5), rgba(255, 255, 255, 0) 40%),
        linear-gradient(180deg, #fbf3e3, var(--chef-cream) 70%, #e9d9bd);
      color: var(--chef-ink);
      box-shadow:
        2px 6px 10px -2px rgba(0, 0, 0, 0.75),
        inset 0 -6px 8px -6px rgba(120, 80, 30, 0.35);
      rotate: 4deg;
      cursor: pointer;
      transition: rotate 0.25s ease, translate 0.25s ease;
      -webkit-tap-highlight-color: transparent;
    }
    .note:hover:not(:disabled) {
      rotate: -2deg;
      translate: 0 -2px;
    }
    .note:active:not(:disabled) {
      translate: 0 1px;
    }
    .note:disabled {
      cursor: default;
    }
    .note:focus-visible {
      outline: 2px solid var(--chef-mustard);
      outline-offset: 4px;
    }
    /* Push pin */
    .tack {
      position: absolute;
      top: -0.35rem;
      left: 50%;
      width: 0.8rem;
      height: 0.8rem;
      margin-left: -0.4rem;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffb59f 0 12%, var(--chef-tomato) 45%, #8f2414 95%);
      box-shadow: 1px 3px 3px rgba(0, 0, 0, 0.6);
    }
    .refresh {
      width: 58%;
      height: 58%;
      fill: none;
      stroke: currentColor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .note.turning .refresh {
      animation: turn 0.9s cubic-bezier(0.5, 0, 0.3, 1) infinite;
    }
    @keyframes turn {
      to {
        rotate: 360deg;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .note.turning .refresh {
        animation: none;
      }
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
      .board {
        padding: 10px;
      }
      .felt {
        padding: 0.9rem 0.8rem 0.75rem;
      }
      .board-head {
        font-size: 0.9rem;
      }
      .board-foot {
        font-size: 0.625rem;
        letter-spacing: 0.14em;
      }
      .rows {
        font-size: 1.65rem;
      }
      .menu {
        gap: 0.35rem;
      }
      .note {
        --size: 2.9rem;
      }
    }
  `,
})
export class BackronymMachineComponent implements AfterViewInit, OnDestroy {
  private cdr = inject(ChangeDetectorRef);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer?: IntersectionObserver;
  private readonly reduceMotion =
    typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  /** Whether the board gets an opening spin when it first comes into view. */
  private readonly opens = !this.reduceMotion && typeof IntersectionObserver !== 'undefined';

  @ViewChildren('strip') private strips!: QueryList<ElementRef<HTMLElement>>;

  /**
   * Until it comes into view the board shows a random line, so the first
   * spin has somewhere to go. Without an opening spin (reduced motion, or
   * no IntersectionObserver) it starts on the featured line.
   */
  reels: Reel[] = FEATURED.map((featured, i) => {
    let word = featured;
    while (this.opens && word === featured && POOLS[i].length > 1) word = pick(POOLS[i]);
    return { letter: LETTERS[i], word, strip: [word] };
  });
  spinning = false;

  /** The first time most of the board is on screen, spin it onto the featured line. */
  ngAfterViewInit() {
    if (!this.opens) return;
    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.observer?.disconnect();
        this.spin(FEATURED);
      },
      { threshold: 0.6 }
    );
    this.observer.observe(this.host.nativeElement.querySelector('.board')!);
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }

  private setWords(words: string[]) {
    this.reels.forEach((r, i) => {
      r.word = words[i];
      r.strip = [r.word];
    });
  }

  /** The board's heading, one plastic letter at a time (spaces kept). */
  readonly headLetters = [...'Today’s specials'];

  /** A word's letters after the first, one plastic letter each. */
  tail(word: string): string[] {
    return [...word.slice(1)];
  }

  get phrase() {
    return this.reels.map((r) => r.word).join(' ');
  }

  /** Spin the board, onto the given words or else a random line. */
  async spin(words?: string[]) {
    if (this.spinning) return;
    // A tap before the board has had its opening spin counts as that spin.
    this.observer?.disconnect();
    this.spinning = true;

    const targets = words
      ? words
      : Math.random() < JACKPOT_CHANCE
        ? pick(OFFICIAL)
        : this.reels.map((r, i) => {
            let word = pick(POOLS[i]);
            while (word === r.word && POOLS[i].length > 1) word = pick(POOLS[i]);
            return word;
          });

    if (!this.reduceMotion) {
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
      this.setWords(targets);
    }

    this.spinning = false;
  }
}
