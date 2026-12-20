import { Injectable, NgZone, computed, inject, signal } from '@angular/core';
import { TRACKS, Track } from './tracks';

/** One animation frame of audio analysis, shared by everything that reacts to the music. */
export interface AudioFrame {
  /** Band levels from low to high frequency, each 0..1, smoothed for display. */
  readonly bands: Float32Array;
  /** Overall loudness, 0..1. */
  energy: number;
  /** Decays from 1 toward 0 after each detected kick/onset in the low end. */
  kick: number;
}

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export const BAND_COUNT = 16;
const MIN_HZ = 40;
const MAX_HZ = 12000;

/**
 * Plays track previews through one shared <audio> element and analyses the
 * output with Web Audio so visuals (the logo) can move with the music.
 *
 * The analysis loop runs outside Angular's zone and pushes frames straight to
 * listeners, so 60fps animation never triggers change detection. Playback
 * state is exposed as signals for templates.
 */
@Injectable({ providedIn: 'root' })
export class PlayerService {
  private zone = inject(NgZone);

  readonly tracks = TRACKS;
  readonly current = signal<Track | null>(null);
  readonly status = signal<PlayerStatus>('idle');
  /** Position in the current clip, 0..1. */
  readonly progress = signal(0);
  readonly isPlaying = computed(() => this.status() === 'playing');
  /** True while playing or about to play (loading). */
  readonly isOn = computed(() => this.status() === 'playing' || this.status() === 'loading');
  /** The mini player is shown once anything has been played. */
  readonly isOpen = computed(() => this.current() !== null);

  private audio?: HTMLAudioElement;
  private ctx?: AudioContext;
  private analyser?: AnalyserNode;
  private freq?: Uint8Array;
  private bandBins: Array<[number, number]> = [];
  private bandPeaks = new Float32Array(BAND_COUNT).fill(0.35);
  private bandAvgs = new Float32Array(BAND_COUNT).fill(0.3);
  private prevBass = 0;
  private lastKickAt = 0;
  private rafId = 0;
  private listeners = new Set<(frame: AudioFrame) => void>();
  private readonly frame: AudioFrame = {
    bands: new Float32Array(BAND_COUNT),
    energy: 0,
    kick: 0,
  };

  isCurrent(track: Track): boolean {
    return this.current()?.id === track.id;
  }

  /** Play a track, or pause/resume it if it is already the current one. */
  toggle(track: Track) {
    if (this.isCurrent(track) && this.status() !== 'error') {
      this.isOn() ? this.pause() : this.resume();
    } else {
      this.play(track);
    }
  }

  play(track: Track) {
    const audio = this.ensureAudio();
    // The AudioContext has to be created inside a user gesture (this call).
    this.ensureGraph();
    this.current.set(track);
    this.progress.set(0);
    this.status.set('loading');
    audio.src = track.preview;
    this.start(audio);
  }

  resume() {
    if (!this.audio || !this.current()) return;
    this.status.set('loading');
    this.start(this.audio);
  }

  pause() {
    this.audio?.pause();
    this.status.set('paused');
  }

  next() {
    const i = this.tracks.findIndex((t) => t.id === this.current()?.id);
    this.play(this.tracks[(i + 1) % this.tracks.length]);
  }

  /** Stop and hide the mini player. */
  close() {
    this.audio?.pause();
    this.current.set(null);
    this.status.set('idle');
    this.progress.set(0);
  }

  /**
   * Subscribe to analysis frames. The callback runs outside Angular's zone on
   * every animation frame while music plays (and while it settles after).
   * Returns an unsubscribe function.
   */
  onFrame(listener: (frame: AudioFrame) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // ---------------------------------------------------------------------------

  private start(audio: HTMLAudioElement) {
    this.ctx?.resume();
    audio.play().catch((err: DOMException) => {
      // AbortError just means another track replaced this one mid-load.
      if (err?.name === 'AbortError') return;
      this.status.set(err?.name === 'NotAllowedError' ? 'paused' : 'error');
    });
  }

  private ensureAudio(): HTMLAudioElement {
    if (this.audio) return this.audio;
    const audio = new Audio();
    // Must be set before src: lets the analyser read cross-origin audio.
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';
    audio.addEventListener('playing', () => {
      this.status.set('playing');
      this.startLoop();
    });
    audio.addEventListener('waiting', () => {
      if (this.status() === 'playing') this.status.set('loading');
    });
    audio.addEventListener('pause', () => {
      // A pause fired while a new clip loads is the old clip being replaced.
      if (this.status() === 'playing') this.status.set('paused');
    });
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) this.progress.set(audio.currentTime / audio.duration);
    });
    audio.addEventListener('ended', () => this.next());
    audio.addEventListener('error', () => {
      if (audio.src) this.status.set('error');
    });
    this.audio = audio;
    return audio;
  }

  private ensureGraph() {
    if (this.ctx || !this.audio) return;
    const Ctx: typeof AudioContext | undefined =
      window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctx) return; // No Web Audio: music still plays, the logo just stays still.
    try {
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(this.audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.55;
      analyser.minDecibels = -80;
      analyser.maxDecibels = -22;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      this.ctx = ctx;
      this.analyser = analyser;
      this.freq = new Uint8Array(analyser.frequencyBinCount);
      this.bandBins = logBands(ctx.sampleRate, analyser.fftSize);
    } catch {
      this.ctx = undefined;
      this.analyser = undefined;
    }
  }

  private startLoop() {
    if (this.rafId || !this.analyser) return;
    this.zone.runOutsideAngular(() => {
      const tick = (now: number) => {
        const settled = this.analyse(now);
        if (settled) {
          // Land exactly on the static logo rather than a hair above it.
          this.frame.bands.fill(0);
          this.frame.energy = 0;
          this.frame.kick = 0;
        }
        for (const listener of this.listeners) listener(this.frame);
        // Keep running while playing, and after a pause until the bars fall to rest.
        if (this.status() === 'playing' || !settled) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = 0;
        }
      };
      this.rafId = requestAnimationFrame(tick);
    });
  }

  /** Updates this.frame. Returns true once everything has decayed to rest. */
  private analyse(now: number): boolean {
    const { bands } = this.frame;
    const live = this.status() === 'playing' && this.analyser && this.freq;
    if (live) this.analyser!.getByteFrequencyData(this.freq!);

    let total = 0;
    let bass = 0;
    for (let b = 0; b < BAND_COUNT; b++) {
      let target = 0;
      if (live) {
        const [lo, hi] = this.bandBins[b];
        let sum = 0;
        for (let i = lo; i <= hi; i++) sum += this.freq![i];
        const raw = sum / ((hi - lo + 1) * 255);
        if (b < 2) bass += raw / 2;
        // Show each band relative to its own recent level, so a band that is
        // always busy (funk mids) still moves instead of sitting at the top,
        // and quiet highs move as much as loud lows.
        const avg = (this.bandAvgs[b] += (raw - this.bandAvgs[b]) * 0.03);
        const floor = avg * 0.8;
        this.bandPeaks[b] = Math.max(raw, this.bandPeaks[b] - 0.0015, avg + 0.06);
        const relative = clamp01((raw - floor) / (this.bandPeaks[b] - floor));
        // Keep some absolute loudness so quiet passages read smaller.
        target = relative * (0.45 + 0.55 * clamp01(raw / 0.55));
      }
      // Fast attack, slower release.
      const k = target > bands[b] ? 0.55 : 0.12;
      bands[b] += (target - bands[b]) * k;
      total += bands[b];
    }
    this.frame.energy = total / BAND_COUNT;

    // Kick detection: a sharp rise in the low end, at most ~5 per second.
    if (live && bass - this.prevBass > 0.045 && bass > 0.45 && now - this.lastKickAt > 190) {
      this.frame.kick = 1;
      this.lastKickAt = now;
    } else {
      this.frame.kick *= 0.86;
    }
    this.prevBass = bass;

    return !live && this.frame.energy < 0.004 && this.frame.kick < 0.01;
  }
}

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Log-spaced [firstBin, lastBin] ranges covering MIN_HZ..MAX_HZ. */
function logBands(sampleRate: number, fftSize: number): Array<[number, number]> {
  const hzPerBin = sampleRate / fftSize;
  const ranges: Array<[number, number]> = [];
  let prevHi = Math.floor(MIN_HZ / hzPerBin) - 1;
  for (let b = 0; b < BAND_COUNT; b++) {
    const hiHz = MIN_HZ * Math.pow(MAX_HZ / MIN_HZ, (b + 1) / BAND_COUNT);
    const lo = prevHi + 1;
    const hi = Math.max(lo, Math.round(hiHz / hzPerBin));
    ranges.push([lo, hi]);
    prevHi = hi;
  }
  return ranges;
}
