import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PlayerService } from './player.service';
import { Track } from './tracks';

/**
 * Floating "now playing" bar. Slides up the first time anything plays and
 * stays while you scroll. Links out to the full song on Spotify/Apple Music.
 */
@Component({
  selector: 'app-mini-player',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="mini-player"
      [class.open]="player.isOpen()"
      role="region"
      aria-label="Music player"
      [attr.aria-hidden]="!player.isOpen()"
      [attr.inert]="player.isOpen() ? null : ''"
    >
      @if (track(); as t) {
        <div class="progress" aria-hidden="true">
          <div class="progress-fill" [style.transform]="'scaleX(' + player.progress() + ')'"></div>
        </div>

        <button type="button" class="thumb" [class.spinning]="player.isPlaying()" (click)="player.toggle(t)" [attr.aria-label]="(player.isOn() ? 'Pause ' : 'Play ') + t.title">
          <img [src]="t.cover" alt="" />
        </button>

        <div class="meta" aria-live="polite">
          <div class="title">{{ t.title }}</div>
          <div class="sub">
            @switch (player.status()) {
              @case ('loading') { Loading… }
              @case ('error') { Preview unavailable }
              @default { C.H.E.F. · 30-sec preview }
            }
          </div>
        </div>

        <div class="controls">
          <button type="button" class="ctrl play" (click)="player.toggle(t)" [attr.aria-label]="player.isOn() ? 'Pause' : 'Play'">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              @if (player.isOn()) {
                <path d="M6.5 5h3.5v14H6.5zM14 5h3.5v14H14z" />
              } @else {
                <path d="M8 4.5v15l12-7.5z" />
              }
            </svg>
          </button>
          <button type="button" class="ctrl" (click)="player.next()" aria-label="Next song">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l10 7-10 7zM16.5 5h3v14h-3z" /></svg>
          </button>
        </div>

        <div class="full">
          <span class="full-label">Full song</span>
          <a [href]="t.spotify" target="_blank" rel="noopener" [attr.aria-label]="t.title + ' on Spotify'">
            <img src="assets/spotify.svg" alt="" />
          </a>
          <a [href]="t.apple" target="_blank" rel="noopener" [attr.aria-label]="t.title + ' on Apple Music'">
            <img src="assets/icons/applemusic.svg" alt="" />
          </a>
        </div>

        <button type="button" class="ctrl close" (click)="player.close()" aria-label="Close player">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      }
    </div>
  `,
  styles: `
    .mini-player {
      position: fixed;
      left: 50%;
      bottom: 16px;
      z-index: 1500;
      width: min(720px, calc(100% - 32px));
      box-sizing: border-box;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      padding: 10px 14px 10px 10px;
      background: rgba(26, 20, 34, 0.86);
      -webkit-backdrop-filter: blur(16px) saturate(1.4);
      backdrop-filter: blur(16px) saturate(1.4);
      color: var(--chef-cream);
      border: 1px solid rgba(246, 234, 214, 0.16);
      border-radius: var(--radius-pill);
      box-shadow: 0 20px 50px -16px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 130, 0, 0.12);
      font-family: var(--font-display);
      transform: translate(-50%, calc(100% + 40px));
      transition: transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.15);
      overflow: hidden;
    }
    .mini-player.open {
      transform: translate(-50%, 0);
    }
    .progress {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3px;
      background: rgba(255, 255, 255, 0.08);
    }
    .progress-fill {
      height: 100%;
      background: var(--stripes);
      transform-origin: left;
      transition: transform 0.25s linear;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: none;
      padding: 0;
      cursor: pointer;
    }
    button:focus-visible,
    a:focus-visible {
      outline: 2px solid var(--chef-orange);
      outline-offset: 2px;
    }
    .thumb {
      flex: none;
      width: 46px;
      height: 46px;
    }
    /* The cover as a little record, turning while it plays */
    .thumb {
      border-radius: 50%;
      box-shadow: 0 0 0 2px rgba(246, 234, 214, 0.25);
    }
    .thumb.spinning img {
      animation: turn 3.6s linear infinite;
    }
    @keyframes turn {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .thumb.spinning img {
        animation: none;
      }
    }
    .thumb img {
      border-radius: 50%;
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .meta {
      flex: 1;
      min-width: 0;
    }
    .title {
      font-size: 1rem;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .sub,
    .full-label {
      font-family: var(--font-text);
      font-weight: 700;
    }
    .sub {
      font-size: 0.75rem;
      opacity: 0.6;
      margin-top: 2px;
      white-space: nowrap;
    }
    .controls {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }
    .ctrl {
      display: grid;
      place-items: center;
      width: 38px;
      height: 38px;
      border-radius: 50%;
      transition: background-color 0.15s, color 0.15s;
    }
    .ctrl svg {
      width: 22px;
      height: 22px;
      fill: currentColor;
    }
    .ctrl:hover {
      color: var(--chef-orange);
    }
    .ctrl.play {
      width: 44px;
      height: 44px;
      background: var(--chef-orange);
      color: var(--chef-black);
    }
    .ctrl.play:hover {
      background: var(--chef-cream);
      color: var(--chef-black);
    }
    .close svg {
      fill: none;
      stroke: currentColor;
      stroke-width: 2.5;
      stroke-linecap: round;
      width: 18px;
      height: 18px;
    }
    .full {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding-left: 0.85rem;
      border-left: 1px solid rgba(255, 255, 255, 0.2);
    }
    .full-label {
      font-size: 0.72rem;
      opacity: 0.6;
      white-space: nowrap;
    }
    .full a {
      display: block;
      line-height: 0;
    }
    .full img {
      width: 24px;
      height: 24px;
      filter: invert(100%);
      transition: opacity 0.15s;
    }
    .full a:hover img {
      opacity: 0.6;
    }
    /* Phones: the full-song links move under the title so it has room. */
    @media (max-width: 576px) {
      .mini-player {
        bottom: 10px;
        width: calc(100% - 20px);
        padding: 9px 12px 9px 10px;
        border-radius: var(--radius-lg);
        display: grid;
        grid-template-columns: 44px minmax(0, 1fr) auto auto;
        grid-template-areas:
          'thumb meta controls close'
          'thumb full controls close';
        column-gap: 0.6rem;
        row-gap: 3px;
      }
      .thumb {
        grid-area: thumb;
        width: 44px;
        height: 44px;
        align-self: center;
      }
      .meta {
        grid-area: meta;
        align-self: end;
      }
      .title {
        font-size: 0.95rem;
      }
      .sub {
        display: none;
      }
      .full {
        grid-area: full;
        align-self: start;
        border-left: none;
        padding-left: 0;
        gap: 0.45rem;
      }
      .full-label {
        font-size: 0.65rem;
      }
      .full img {
        width: 18px;
        height: 18px;
      }
      .controls {
        grid-area: controls;
        gap: 0.15rem;
      }
      .ctrl.close {
        grid-area: close;
        width: 28px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .mini-player {
        transition: none;
      }
    }
  `,
})
export class MiniPlayerComponent {
  readonly player = inject(PlayerService);

  // Keep showing the last track while the bar slides away after closing.
  private last: Track | null = null;
  readonly track = computed(() => {
    const current = this.player.current();
    if (current) this.last = current;
    return this.last;
  });
}
