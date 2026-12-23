/**
 * App-Root Singleton Zen Background Music & Interactive SFX Manager.
 *
 * ZERO EXTERNAL AUDIO URLS · ZERO CORS / 404 ERRORS · 100% OFFLINE & MOBILE SAFARI SAFE:
 * - Synthesizes 3 calm East-Asian instrumental ambient tracks via Web Audio API:
 *     1) `co_cam`     — Cổ Cầm Tĩnh Tâm (gentle plucked guqin D-pentatonic notes + warm harmonic)
 *     2) `sao_truc`   — Sáo Trúc Thiền Trà (soft bamboo flute legato phrasing + subtle airy breath)
 *     3) `nhac_thien` — Nhạc Thiền Nhẹ (warm singing bowl overtones + deep meditative drone)
 * - Autoplay Policy Compliant (Chrome & Safari iOS):
 *     - Never attempts audio playback before a user gesture (0 `NotAllowedError` in console).
 *     - Persists `bgmEnabled`, `ambience`, `bgmVolume`, `sfxEnabled`, `sfxVolume` in `localStorage`.
 *     - If user had music enabled in a prior session, enters `pendingResume` cleanly and smoothly
 *       fades in on the first user click/tap anywhere in the app.
 * - Smooth fade-in (0.9s) and fade-out (0.35s) on toggle and track transitions.
 * - Fails gracefully if Web Audio is blocked/unavailable (`audioSupported: false`).
 */

export type ZenAmbienceId = 'co_cam' | 'sao_truc' | 'nhac_thien';
export type SfxKind = 'click' | 'cast' | 'complete';

export interface ZenAudioState {
  bgmEnabled: boolean;
  isPlaying: boolean;
  pendingResume: boolean;
  audioSupported: boolean;
  preloadMode: 'none';
  sfxEnabled: boolean;
  ambience: ZenAmbienceId;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  unlocked: boolean;
}

export const ZEN_AMBIENCE_LIST: ReadonlyArray<{
  id: ZenAmbienceId;
  label: string;
  desc: string;
}> = [
  {
    id: 'co_cam',
    label: 'Cổ Cầm Tĩnh Tâm',
    desc: 'Tiếng đàn cầm ngũ cung dịu dàng, sâu lắng',
  },
  {
    id: 'sao_truc',
    label: 'Sáo Trúc Thiền Trà',
    desc: 'Âm sáo trúc ngân êm, khoan thai như gió nhẹ',
  },
  {
    id: 'nhac_thien',
    label: 'Nhạc Thiền Nhẹ',
    desc: 'Âm trầm thiền định kết hợp tiếng chuông xoay chậm rãi',
  },
];

const STORAGE_KEY = 'chudich_audio_prefs_v8';
const LEGACY_STORAGE_KEY = 'chudich_audio_prefs_v7';
const PENTATONIC_HZ = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25]; // D major pentatonic
const FLUTE_MELODY_INDICES = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 4, 3, 2, 0];

function normalizeAmbienceId(raw: unknown): ZenAmbienceId {
  if (raw === 'co_cam' || raw === 'sao_truc' || raw === 'nhac_thien') return raw;
  if (raw === 'thien_duong') return 'nhac_thien';
  if (raw === 'chuong_dem') return 'sao_truc';
  return 'co_cam';
}

function detectAudioSupport(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
  );
}

function loadAudioPrefs(): Pick<
  ZenAudioState,
  'bgmEnabled' | 'sfxEnabled' | 'ambience' | 'bgmVolume' | 'sfxVolume'
> {
  const defaults = {
    bgmEnabled: false,
    sfxEnabled: true,
    ambience: 'co_cam' as ZenAmbienceId,
    bgmVolume: 0.35,
    sfxVolume: 0.45,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Record<string, unknown>;
    return {
      bgmEnabled: typeof p.bgmEnabled === 'boolean' ? p.bgmEnabled : defaults.bgmEnabled,
      sfxEnabled: typeof p.sfxEnabled === 'boolean' ? p.sfxEnabled : defaults.sfxEnabled,
      ambience: normalizeAmbienceId(p.ambience),
      bgmVolume:
        typeof p.bgmVolume === 'number'
          ? Math.max(0, Math.min(1, p.bgmVolume))
          : defaults.bgmVolume,
      sfxVolume:
        typeof p.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, p.sfxVolume))
          : defaults.sfxVolume,
    };
  } catch {
    return defaults;
  }
}

class ZenAudioManager {
  private state: ZenAudioState;
  private listeners = new Set<(s: ZenAudioState) => void>();
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private fadeOutTimer: ReturnType<typeof setTimeout> | null = null;
  private noteStep = 0;
  private gestureBound = false;

  constructor() {
    const prefs = loadAudioPrefs();
    const supported = detectAudioSupport();
    this.state = {
      ...prefs,
      audioSupported: supported,
      preloadMode: 'none',
      isPlaying: false,
      // Respect Autoplay Policy: if user previously enabled BGM, wait silently for first user gesture
      pendingResume: supported && prefs.bgmEnabled,
      unlocked: false,
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          void this.ctx.suspend().catch(() => {});
        } else if (this.state.bgmEnabled && this.state.isPlaying && this.state.unlocked) {
          void this.ctx.resume().catch(() => {});
        }
      });
    }
  }

  /**
   * Called once by App-root `<AudioProvider>` so persisted BGM resumes smoothly
   * on the first user gesture (Chrome desktop/mobile + Safari iOS touchend)
   * without throwing browser `NotAllowedError`.
   */
  bindAutoplayResumeGesture(): () => void {
    if (typeof window === 'undefined' || this.gestureBound) return () => {};
    this.gestureBound = true;

    const cleanup = () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('touchend', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      this.gestureBound = false;
    };

    const handleFirstGesture = () => {
      if (this.state.pendingResume && this.state.bgmEnabled && !this.state.isPlaying) {
        this.startBgmLoop();
      }
      cleanup();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('touchend', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    return cleanup;
  }

  getState(): ZenAudioState {
    return this.state;
  }

  subscribe(fn: (s: ZenAudioState) => void): () => void {
    this.listeners.add(fn);
    fn(this.state);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private persistAndNotify() {
    if (typeof window !== 'undefined') {
      try {
        const { bgmEnabled, sfxEnabled, ambience, bgmVolume, sfxVolume } = this.state;
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ bgmEnabled, sfxEnabled, ambience, bgmVolume, sfxVolume }),
        );
      } catch {
        // ignore quota errors
      }
    }
    for (const fn of this.listeners) fn(this.state);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      if (this.state.audioSupported) {
        this.state = { ...this.state, audioSupported: false, isPlaying: false, pendingResume: false };
        this.persistAndNotify();
      }
      return null;
    }

    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (!this.state.unlocked) {
        this.state = { ...this.state, unlocked: true };
      }
      return this.ctx;
    } catch {
      this.state = { ...this.state, audioSupported: false, isPlaying: false, pendingResume: false };
      this.persistAndNotify();
      return null;
    }
  }

  private stopBgmNodes(smoothFadeOut = true) {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.fadeOutTimer) {
      clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }

    const prevOscs = this.droneOscs;
    const prevGain = this.bgmGain;
    this.droneOscs = [];
    this.bgmGain = null;

    const cleanupOscs = () => {
      for (const osc of prevOscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }
      try {
        prevGain?.disconnect();
      } catch {
        // ignore
      }
    };

    if (smoothFadeOut && prevGain && this.ctx && prevOscs.length > 0) {
      try {
        const now = this.ctx.currentTime;
        prevGain.gain.cancelScheduledValues(now);
        prevGain.gain.setValueAtTime(Math.max(0.0001, prevGain.gain.value), now);
        prevGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        this.fadeOutTimer = setTimeout(cleanupOscs, 380);
        return;
      } catch {
        // fall through to immediate cleanup
      }
    }

    cleanupOscs();
  }

  private startBgmLoop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopBgmNodes(true);

    const master = ctx.createGain();
    const now = ctx.currentTime;
    const targetVol = Math.max(0.001, this.state.bgmVolume * 0.24);
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(targetVol, now + 0.9);
    master.connect(ctx.destination);
    this.bgmGain = master;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value =
      this.state.ambience === 'nhac_thien'
        ? 440
        : this.state.ambience === 'sao_truc'
          ? 1100
          : 820;
    filter.connect(master);

    // Warm base harmonic drone
    const droneFreqs =
      this.state.ambience === 'sao_truc'
        ? [146.83, 293.66]
        : this.state.ambience === 'nhac_thien'
          ? [110.0, 164.81]
          : [146.83, 220.0];

    for (const freq of droneFreqs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.value = this.state.ambience === 'sao_truc' ? 0.1 : 0.16;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.droneOscs.push(osc);
    }

    const intervalMs =
      this.state.ambience === 'co_cam'
        ? 2300
        : this.state.ambience === 'sao_truc'
          ? 2900
          : 3800;

    const playVoice = () => {
      if (!this.ctx || !this.bgmGain || !this.state.bgmEnabled || document.hidden) return;
      try {
        const t = this.ctx.currentTime;
        const step = this.noteStep++;

        if (this.state.ambience === 'sao_truc') {
          // Bamboo flute legato phrase with subtle vibrato
          const freq = PENTATONIC_HZ[FLUTE_MELODY_INDICES[step % FLUTE_MELODY_INDICES.length]];
          const osc = this.ctx.createOscillator();
          const lfo = this.ctx.createOscillator();
          const lfoGain = this.ctx.createGain();
          const env = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          lfo.frequency.value = 4.6;
          lfoGain.gain.value = 2.2;
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);

          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(0.22, t + 0.45);
          env.gain.setValueAtTime(0.18, t + 1.6);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 2.75);

          osc.connect(env);
          env.connect(filter);
          osc.start(t);
          lfo.start(t);
          osc.stop(t + 2.8);
          lfo.stop(t + 2.8);
          return;
        }

        // Cổ cầm (plucked guqin) or Nhạc thiền nhẹ (warm singing bowl)
        const idx = (step * 3 + (step % 2)) % PENTATONIC_HZ.length;
        const baseFreq = PENTATONIC_HZ[idx];
        const freq = this.state.ambience === 'nhac_thien' ? baseFreq * 0.5 : baseFreq;

        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const overtoneGain = this.ctx.createGain();
        const env = this.ctx.createGain();
        osc.type = this.state.ambience === 'co_cam' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);

        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(
          this.state.ambience === 'co_cam' ? freq * 2 : freq * 2.756,
          t,
        );
        overtoneGain.gain.value = this.state.ambience === 'co_cam' ? 0.14 : 0.1;

        const duration = this.state.ambience === 'co_cam' ? 2.2 : 3.6;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.24, t + 0.055);
        env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

        osc.connect(env);
        overtone.connect(overtoneGain);
        overtoneGain.connect(env);
        env.connect(filter);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + duration + 0.08);
        overtone.stop(t + duration + 0.08);
      } catch {
        // ignore audio scheduling edge cases
      }
    };

    playVoice();
    this.loopTimer = setInterval(playVoice, intervalMs);
    this.state = { ...this.state, isPlaying: true, pendingResume: false };
    this.persistAndNotify();
  }

  setBgmEnabled(enabled: boolean) {
    if (!this.state.audioSupported && enabled) return;
    this.state = {
      ...this.state,
      bgmEnabled: enabled,
      pendingResume: false,
      isPlaying: enabled ? this.state.isPlaying : false,
    };
    if (enabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmNodes(true);
      this.persistAndNotify();
    }
  }

  setSfxEnabled(enabled: boolean) {
    this.state = { ...this.state, sfxEnabled: enabled };
    this.persistAndNotify();
    if (enabled) this.playSfx('click');
  }

  setAmbience(ambience: ZenAmbienceId) {
    this.state = { ...this.state, ambience };
    if (this.state.bgmEnabled) {
      this.startBgmLoop();
    } else {
      this.persistAndNotify();
    }
  }

  setBgmVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.state = { ...this.state, bgmVolume: clamped };
    if (this.bgmGain && this.ctx && this.state.bgmEnabled && this.state.isPlaying) {
      this.bgmGain.gain.setTargetAtTime(
        Math.max(0.0001, clamped * 0.24),
        this.ctx.currentTime,
        0.08,
      );
    }
    this.persistAndNotify();
  }

  setSfxVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.state = { ...this.state, sfxVolume: clamped };
    this.persistAndNotify();
  }

  /** Plays a gentle, zero-latency synthesized UI SFX (zero network/404/CORS risk). */
  playSfx(kind: SfxKind) {
    if (!this.state.sfxEnabled || this.state.sfxVolume <= 0.01 || !this.state.audioSupported) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const gain = ctx.createGain();
      const vol = this.state.sfxVolume * 0.2;
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      if (kind === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, t);
        osc.frequency.exponentialRampToValueAtTime(340, t + 0.065);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol * 0.7, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.08);
      } else if (kind === 'cast') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, t);
        osc.frequency.exponentialRampToValueAtTime(392.0, t + 0.45);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.58);
      } else {
        const freqs = [587.33, 880.0];
        freqs.forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, t + i * 0.07);
          g.gain.setValueAtTime(0.0001, t + i * 0.07);
          g.gain.linearRampToValueAtTime(vol * 0.75, t + i * 0.07 + 0.015);
          g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.6);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(t + i * 0.07);
          o.stop(t + i * 0.07 + 0.62);
        });
      }
    } catch {
      // ignore audio restrictions
    }
  }
}

export const zenAudioManager = new ZenAudioManager();
