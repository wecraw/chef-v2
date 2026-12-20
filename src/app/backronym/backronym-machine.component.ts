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

        <!-- The pull handle: tap it or drag the knob down to change the board. -->
        <div class="lever" [class.dragging]="dragging" [style.--pull]="pull">
          <button
            type="button"
            class="knob-hit"
            aria-label="Change what C.H.E.F. stands for"
            [disabled]="spinning"
            (pointerdown)="grab($event)"
            (pointermove)="drag($event)"
            (pointerup)="release($event)"
            (pointercancel)="cancelDrag()"
            (click)="keyPull($event)"
          >
            <span class="track" aria-hidden="true"></span>
            <span class="knob" aria-hidden="true"></span>
          </button>
          <span class="pull-label" aria-hidden="true">
            @for (ch of pullLetters; track $index) {
              <span class="ch">{{ ch }}</span>
            }
          </span>
        </div>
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

    /* The words plus the pull handle beside them */
    .menu {
      display: flex;
      align-items: stretch;
      justify-content: center;
      gap: 0.6rem;
    }
    .menu .rows {
      margin: 0;
      width: min(100% - 3.5rem, 9em);
    }

    /* Pull handle: a chrome slot with an orange ball you pull down */
    .lever {
      --travel: 3.2rem;
      flex: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      padding-top: 0.2rem;
    }
    .knob-hit {
      position: relative;
      flex: 1;
      width: 2.75rem;
      min-height: calc(var(--travel) + 2.5rem);
      padding: 0;
      border: 0;
      background: none;
      cursor: grab;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
    }
    .knob-hit:disabled {
      cursor: default;
    }
    .knob-hit:focus-visible {
      outline: 2px solid var(--chef-mustard);
      outline-offset: 3px;
      border-radius: 999px;
    }
    .track {
      position: absolute;
      left: 50%;
      top: 1rem;
      bottom: 0.4rem;
      width: 7px;
      translate: -50% 0;
      border-radius: 999px;
      background: linear-gradient(90deg, #6d6a70, #e8e4dc 45%, #8d8990 70%, #4a474d);
      box-shadow: 0 2px 3px rgba(0, 0, 0, 0.7);
    }
    /* Base the rod is bolted into */
    .track::after {
      content: '';
      position: absolute;
      left: 50%;
      bottom: -0.35rem;
      width: 1.3rem;
      height: 0.55rem;
      translate: -50% 0;
      border-radius: 3px;
      background: linear-gradient(180deg, #a9a5ac, #4a474d);
      box-shadow: 0 2px 3px rgba(0, 0, 0, 0.7);
    }
    .knob {
      position: absolute;
      left: 50%;
      top: 0;
      width: 2.1rem;
      height: 2.1rem;
      margin-left: -1.05rem;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 30%, #ffd2a0 0 8%, var(--chef-orange) 30%, #b04f00 85%);
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.75), inset 0 -3px 4px rgba(0, 0, 0, 0.3);
      transform: translateY(calc(var(--pull, 0) * var(--travel)));
      /* Springs back with a little overshoot */
      transition: transform 0.55s cubic-bezier(0.3, 1.6, 0.5, 1);
    }
    .lever.dragging .knob {
      transition: none;
    }
    .knob-hit:not(:disabled):hover .knob {
      transform: translateY(calc(max(var(--pull, 0), 0.08) * var(--travel)));
    }
    .knob-hit:disabled .knob {
      filter: saturate(0.7);
    }
    .pull-label {
      display: flex;
      gap: 0.04em;
      font-family: var(--font-text);
      font-weight: 700;
      font-stretch: 85%;
      font-size: 0.75rem;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }
    .pull-label .ch {
      color: var(--chef-mustard);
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
      .lever {
        --travel: 2.6rem;
      }
      .knob-hit {
        width: 2.4rem;
      }
      .knob {
        width: 1.8rem;
        height: 1.8rem;
        margin-left: -0.9rem;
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

  /** How far down the handle is pulled, 0 (up) to 1 (all the way down). */
  pull = 0;
  dragging = false;
  private grabY: number | null = null;
  private moved = false;
  readonly pullLetters = [...'Pull'];

  /** Pixels the knob can travel, read from the page so it matches the CSS. */
  private travelPx(el: HTMLElement) {
    return parseFloat(getComputedStyle(el.closest('.lever')!).getPropertyValue('--travel')) * 16 || 50;
  }

  grab(e: PointerEvent) {
    if (this.spinning) return;
    this.grabY = e.clientY;
    this.moved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  drag(e: PointerEvent) {
    if (this.grabY === null) return;
    const dy = e.clientY - this.grabY;
    if (Math.abs(dy) > 4) this.moved = true;
    if (!this.moved) return;
    this.dragging = true;
    this.pull = Math.min(1, Math.max(0, dy / this.travelPx(e.currentTarget as HTMLElement)));
  }

  release(_e: PointerEvent) {
    if (this.grabY === null) return;
    const pulledEnough = !this.moved || this.pull > 0.45;
    this.grabY = null;
    this.dragging = false;
    if (pulledEnough) this.yank();
    else this.pull = 0;
  }

  cancelDrag() {
    this.grabY = null;
    this.dragging = false;
    this.pull = 0;
  }

  /** Enter or Space on the handle. Pointer taps are handled in release(). */
  keyPull(e: MouseEvent) {
    if (e.detail === 0) this.yank();
  }

  /** Snap the handle down, let it spring back, and change the board. */
  private yank() {
    if (this.spinning) return;
    this.pull = 1;
    setTimeout(() => {
      this.pull = 0;
      this.cdr.detectChanges();
    }, 140);
    this.spin();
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

  async spin() {
    if (this.spinning) return;
    this.spinning = true;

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
}
