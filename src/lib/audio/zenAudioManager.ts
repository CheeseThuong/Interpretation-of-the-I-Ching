/**
 * App-Root Singleton Buddhist Zen Meditation Audio & Interactive SFX Manager.
 *
 * 3-LAYER HYBRID ARCHITECTURE · 0 KB INITIAL LOAD · 100% PC / iOS SAFARI / ANDROID / SSR SAFE:
 * - Primary Source (`youtube`): Lazy-loaded YouTube IFrame Player API streaming the curated
 *   Buddhist Zen Playlist (`PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG`). Loads 0 KB of YouTube script
 *   until the user first taps Play; provides Play/Pause, Prev/Next, Shuffle, Track Title, Volume & Sleep Timer.
 * - Fallback & Local Source (`local_synth` — `BuddhistZenSynth` pure Web Audio API):
 *   4 curated Buddhist Zen meditation spaces (Chuông Chùa, Chuông Xoay, Hơi Thở Hoa Sen, Cổ Cầm Thiền Định).
 *   Activates instantaneously if the user selects local mode or if YouTube is offline/blocked/errors.
 */

import {
  YOUTUBE_ZEN_PLAYLIST_ID,
  YOUTUBE_ZEN_PLAYLIST_URL,
  YouTubeAudioEngine,
  canMountYouTubeIframe,
  hasYouTubeApiScript,
  type YouTubeFallbackReason,
} from './youtubeAudioEngine';

export { YOUTUBE_ZEN_PLAYLIST_ID, YOUTUBE_ZEN_PLAYLIST_URL, hasYouTubeApiScript };

export type AudioSourceMode = 'youtube' | 'local_synth';

export type ZenAmbienceId =
  | 'chuong_chua'
  | 'chuong_xoay'
  | 'hoi_tho_hoa_sen'
  | 'co_cam_thien';

export type SleepTimerMinutes = 0 | 15 | 30 | 60;
export type SfxKind = 'click' | 'cast' | 'complete';

export interface ZenAmbienceTrack {
  id: ZenAmbienceId;
  label: string;
  desc: string;
  localFilePath: string;
}

export interface ZenAudioState {
  bgmEnabled: boolean;
  isPlaying: boolean;
  pendingResume: boolean;
  audioSupported: boolean;
  preloadMode: 'none';
  sourceMode: AudioSourceMode;
  activeLayer: 'youtube' | 'synth' | 'local';
  playlistId: string;
  currentTrackTitle: string;
  shuffle: boolean;
  youtubeLoading: boolean;
  fallbackNotice: string | null;
  sfxEnabled: boolean;
  ambience: ZenAmbienceId;
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  sleepTimerMinutes: SleepTimerMinutes;
  sleepTimerEndsAt: number | null;
  unlocked: boolean;
}

export const ZEN_AMBIENCE_LIST: ReadonlyArray<ZenAmbienceTrack> = [
  {
    id: 'chuong_chua',
    label: 'Chuông Chùa & Thiền Trà',
    desc: 'Tiếng chuông đại hồng chung ngân sâu êm dịu, âm nền ngũ cung tĩnh tại',
    localFilePath: '/audio/chuong-chua-thien-tra.opus',
  },
  {
    id: 'chuong_xoay',
    label: 'Chuông Xoay Tĩnh Tâm (Singing Bowl)',
    desc: 'Âm tần chuông xoay Tây Tạng hòa âm ấm áp, thư giãn sâu',
    localFilePath: '/audio/chuong-xoay-tinh-tam.opus',
  },
  {
    id: 'hoi_tho_hoa_sen',
    label: 'Hơi Thở Hoa Sen (Tiếng Khánh & Gió Thiền)',
    desc: 'Tiếng khánh thanh thoát hòa âm gió nhẹ & chuông nhỏ',
    localFilePath: '/audio/hoi-tho-hoa-sen.opus',
  },
  {
    id: 'co_cam_thien',
    label: 'Cổ Cầm Thiền Định',
    desc: 'Giai điệu không lời chậm rãi, an nhiên',
    localFilePath: '/audio/co-cam-thien-dinh.opus',
  },
];

export const SLEEP_TIMER_OPTIONS: ReadonlyArray<{
  minutes: SleepTimerMinutes;
  label: string;
}> = [
  { minutes: 15, label: '15p' },
  { minutes: 30, label: '30p' },
  { minutes: 60, label: '60p' },
  { minutes: 0, label: 'Tắt' },
];

export const AUDIO_STORAGE_KEY = 'chudich_audio_prefs_v9';
const LEGACY_STORAGE_KEYS = ['chudich_audio_prefs_v8', 'chudich_audio_prefs_v7'] as const;
const DEFAULT_YOUTUBE_TITLE = 'Danh sách Nhạc Thiền Tĩnh Tâm';

const FADE_IN_SEC = 1.2;
const FADE_OUT_SEC = 0.5;
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // C/D warm Buddhist pentatonic
const TEMPLE_BELL_HZ = [110.0, 130.81, 146.83, 130.81];
const KHANH_CHIME_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 659.25];
const GUQIN_MELODY_INDICES = [1, 3, 4, 5, 4, 3, 2, 1, 4, 6, 5, 4, 3, 1];

export function normalizeAmbienceId(raw: unknown): ZenAmbienceId {
  if (
    raw === 'chuong_chua' ||
    raw === 'chuong_xoay' ||
    raw === 'hoi_tho_hoa_sen' ||
    raw === 'co_cam_thien'
  ) {
    return raw;
  }
  // Seamless migration for legacy saved preferences
  if (raw === 'co_cam') return 'co_cam_thien';
  if (raw === 'sao_truc') return 'hoi_tho_hoa_sen';
  if (raw === 'nhac_thien' || raw === 'thien_duong') return 'chuong_xoay';
  if (raw === 'chuong_dem') return 'chuong_chua';
  return 'chuong_chua';
}

export function normalizeSleepTimerMinutes(raw: unknown): SleepTimerMinutes {
  if (raw === 15 || raw === 30 || raw === 60 || raw === 0) return raw;
  return 0;
}

export function normalizeSourceMode(raw: unknown): AudioSourceMode {
  return raw === 'local_synth' ? 'local_synth' : 'youtube';
}

function getAudioContextCtor(): (new () => AudioContext) | null {
  if (typeof window === 'undefined') return null;
  const ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: new () => AudioContext }).webkitAudioContext;
  return typeof ctor === 'function' ? ctor : null;
}

function detectAudioSupport(): boolean {
  return getAudioContextCtor() !== null || canMountYouTubeIframe();
}

function loadAudioPrefs(): Pick<
  ZenAudioState,
  | 'bgmEnabled'
  | 'sfxEnabled'
  | 'ambience'
  | 'bgmVolume'
  | 'sfxVolume'
  | 'sleepTimerMinutes'
  | 'sourceMode'
  | 'shuffle'
> {
  const defaults = {
    bgmEnabled: false,
    sfxEnabled: true,
    ambience: 'chuong_chua' as ZenAmbienceId,
    bgmVolume: 0.36,
    sfxVolume: 0.45,
    sleepTimerMinutes: 0 as SleepTimerMinutes,
    sourceMode: 'youtube' as AudioSourceMode,
    shuffle: false,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    let raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        raw = localStorage.getItem(legacyKey);
        if (raw) break;
      }
    }
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Record<string, unknown>;
    return {
      bgmEnabled: typeof p.bgmEnabled === 'boolean' ? p.bgmEnabled : defaults.bgmEnabled,
      sfxEnabled: typeof p.sfxEnabled === 'boolean' ? p.sfxEnabled : defaults.sfxEnabled,
      ambience: normalizeAmbienceId(p.ambience),
      bgmVolume:
        typeof p.bgmVolume === 'number' && Number.isFinite(p.bgmVolume)
          ? Math.max(0, Math.min(1, p.bgmVolume))
          : defaults.bgmVolume,
      sfxVolume:
        typeof p.sfxVolume === 'number' && Number.isFinite(p.sfxVolume)
          ? Math.max(0, Math.min(1, p.sfxVolume))
          : defaults.sfxVolume,
      sleepTimerMinutes: normalizeSleepTimerMinutes(p.sleepTimerMinutes),
      sourceMode: normalizeSourceMode(p.sourceMode),
      shuffle: typeof p.shuffle === 'boolean' ? p.shuffle : defaults.shuffle,
    };
  } catch {
    return defaults;
  }
}

/**
 * Layer 2 Pure Web Audio API Synthesizer for Buddhist Zen Meditation Soundscapes.
 * Zero external network dependencies, soft-filtered, non-clipping, safe in SSR/jsdom.
 */
export class BuddhistZenSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeOscs: OscillatorNode[] = [];
  private activeBuffers: AudioBufferSourceNode[] = [];
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private fadeOutTimer: ReturnType<typeof setTimeout> | null = null;
  private noteStep = 0;

  ensureContext(): AudioContext | null {
    const AudioCtx = getAudioContextCtor();
    if (!AudioCtx) return null;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  suspendIfRunning() {
    if (this.ctx && typeof this.ctx.suspend === 'function') {
      void this.ctx.suspend().catch(() => {});
    }
  }

  resumeIfSuspended() {
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      void this.ctx.resume().catch(() => {});
    }
  }

  setVolume(volume: number) {
    if (!this.masterGain || !this.ctx) return;
    try {
      const clamped = Math.max(0, Math.min(1, volume));
      const target = Math.max(0.0001, clamped * 0.24);
      if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
        this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      } else {
        this.masterGain.gain.value = target;
      }
    } catch {
      // ignore scheduling edge cases
    }
  }

  stop(smoothFadeOut = true) {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.fadeOutTimer) {
      clearTimeout(this.fadeOutTimer);
      this.fadeOutTimer = null;
    }

    const prevOscs = this.activeOscs;
    const prevBuffers = this.activeBuffers;
    const prevNodes = this.activeNodes;
    const prevGain = this.masterGain;

    this.activeOscs = [];
    this.activeBuffers = [];
    this.activeNodes = [];
    this.masterGain = null;

    const cleanup = () => {
      for (const osc of prevOscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      }
      for (const src of prevBuffers) {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }
      for (const node of prevNodes) {
        try {
          node.disconnect();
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

    if (
      smoothFadeOut &&
      prevGain &&
      this.ctx &&
      (prevOscs.length > 0 || prevBuffers.length > 0)
    ) {
      try {
        const now = this.ctx.currentTime;
        prevGain.gain.cancelScheduledValues(now);
        prevGain.gain.setValueAtTime(Math.max(0.0001, prevGain.gain.value || 0.05), now);
        prevGain.gain.exponentialRampToValueAtTime(0.0001, now + FADE_OUT_SEC);
        this.fadeOutTimer = setTimeout(cleanup, Math.round(FADE_OUT_SEC * 1000) + 40);
        return;
      } catch {
        // fall through to immediate cleanup
      }
    }

    cleanup();
  }

  start(ambience: ZenAmbienceId, volume: number): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.stop(true);

    try {
      const master = ctx.createGain();
      const now = ctx.currentTime;
      const targetVol = Math.max(0.001, Math.max(0, Math.min(1, volume)) * 0.24);
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(targetVol, now + FADE_IN_SEC);

      // Gentle master warm filter
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value =
        ambience === 'chuong_chua'
          ? 640
          : ambience === 'chuong_xoay'
            ? 780
            : ambience === 'hoi_tho_hoa_sen'
              ? 1350
              : 860;

      // Soft dynamics protection if browser supports DynamicsCompressorNode
      if (typeof ctx.createDynamicsCompressor === 'function') {
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.ratio.value = 4;
        filter.connect(comp);
        comp.connect(master);
        this.activeNodes.push(comp);
      } else {
        filter.connect(master);
      }

      master.connect(ctx.destination);
      this.masterGain = master;
      this.activeNodes.push(filter);

      // Continuous meditative foundation bed tailored per Buddhist space
      this.setupAmbientBed(ctx, filter, ambience);

      const intervalMs =
        ambience === 'chuong_chua'
          ? 5200
          : ambience === 'chuong_xoay'
            ? 4400
            : ambience === 'hoi_tho_hoa_sen'
              ? 3500
              : 2800;

      const triggerVoice = () => {
        if (!this.ctx || !this.masterGain) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        this.playVoice(this.ctx, filter, ambience);
      };

      triggerVoice();
      this.loopTimer = setInterval(triggerVoice, intervalMs);
      return true;
    } catch {
      this.stop(false);
      return false;
    }
  }

  private setupAmbientBed(ctx: AudioContext, dest: AudioNode, ambience: ZenAmbienceId) {
    // Track 3 adds a soft filtered zen wind breath bed when AudioBuffer is supported
    if (ambience === 'hoi_tho_hoa_sen' && typeof ctx.createBuffer === 'function') {
      try {
        const sampleRate = ctx.sampleRate || 44100;
        const length = Math.min(sampleRate * 3, 132300);
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.996 * b0 + white * 0.04;
          b1 = 0.98 * b1 + b0 * 0.08;
          data[i] = b1 * 0.55;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const windBand = ctx.createBiquadFilter();
        windBand.type = 'bandpass';
        windBand.frequency.value = 340;
        windBand.Q.value = 0.9;

        const windGain = ctx.createGain();
        windGain.gain.value = 0.14;

        noise.connect(windBand);
        windBand.connect(windGain);
        windGain.connect(dest);
        noise.start();
        this.activeBuffers.push(noise);
        this.activeNodes.push(windBand, windGain);
      } catch {
        // graceful no-op in minimal AudioContext mocks
      }
    }

    // Harmonic meditative drone frequencies tailored to each track
    const droneSpec: Array<{ freq: number; gain: number }> =
      ambience === 'chuong_chua'
        ? [
            { freq: 110.0, gain: 0.13 }, // A2 temple hum
            { freq: 164.81, gain: 0.08 }, // E3 fifth warmth
          ]
        : ambience === 'chuong_xoay'
          ? [
              { freq: 136.1, gain: 0.14 }, // Om Tibetan bowl fundamental
              { freq: 137.35, gain: 0.11 }, // 1.25Hz warm meditative beating
              { freq: 272.2, gain: 0.05 }, // soft octave shimmer
            ]
          : ambience === 'hoi_tho_hoa_sen'
            ? [
                { freq: 196.0, gain: 0.07 }, // G3 airy lotus pad
                { freq: 293.66, gain: 0.05 }, // D4 gentle fifth
              ]
            : [
                { freq: 146.83, gain: 0.12 }, // D3 guqin foundation
                { freq: 220.0, gain: 0.08 }, // A3 open string resonance
              ];

    for (const item of droneSpec) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = item.freq;
      g.gain.value = item.gain;
      osc.connect(g);
      g.connect(dest);
      osc.start();
      this.activeOscs.push(osc);
      this.activeNodes.push(g);
    }
  }

  private playVoice(ctx: AudioContext, dest: AudioNode, ambience: ZenAmbienceId) {
    try {
      const t = ctx.currentTime;
      const step = this.noteStep++;

      if (ambience === 'chuong_chua') {
        // Đại Hồng Chung deep bronze temple bell (fundamental + hum + metallic partials)
        const base = TEMPLE_BELL_HZ[step % TEMPLE_BELL_HZ.length];
        const partials: Array<{ ratio: number; amp: number; decay: number }> = [
          { ratio: 1.0, amp: 0.24, decay: 4.8 },
          { ratio: 1.498, amp: 0.09, decay: 3.4 },
          { ratio: 2.0, amp: 0.1, decay: 3.0 },
          { ratio: 2.756, amp: 0.055, decay: 2.2 },
        ];
        for (const p of partials) {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(base * p.ratio, t);
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(p.amp, t + 0.045);
          env.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
          osc.connect(env);
          env.connect(dest);
          osc.start(t);
          osc.stop(t + p.decay + 0.08);
        }
        return;
      }

      if (ambience === 'chuong_xoay') {
        // Tibetan Singing Bowl strike with slow shimmer partials
        const bowlBase = [174.61, 204.15, 256.0, 204.15][step % 4];
        const partials: Array<{ ratio: number; amp: number; decay: number }> = [
          { ratio: 1.0, amp: 0.22, decay: 4.1 },
          { ratio: 2.76, amp: 0.085, decay: 3.2 },
          { ratio: 5.4, amp: 0.03, decay: 2.1 },
        ];
        for (const p of partials) {
          const osc = ctx.createOscillator();
          const env = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(bowlBase * p.ratio, t);
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime(p.amp, t + 0.09);
          env.gain.exponentialRampToValueAtTime(0.0001, t + p.decay);
          osc.connect(env);
          env.connect(dest);
          osc.start(t);
          osc.stop(t + p.decay + 0.08);
        }
        return;
      }

      if (ambience === 'hoi_tho_hoa_sen') {
        // Pure crystalline stone/bronze Khánh chime
        const freq = KHANH_CHIME_HZ[step % KHANH_CHIME_HZ.length];
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const overGain = ctx.createGain();
        const env = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(freq * 2.5, t);
        overGain.gain.value = 0.09;

        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(0.18, t + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);

        osc.connect(env);
        overtone.connect(overGain);
        overGain.connect(env);
        env.connect(dest);
        osc.start(t);
        overtone.start(t);
        osc.stop(t + 3.2);
        overtone.stop(t + 3.2);
        return;
      }

      // Cổ Cầm Thiền Định — contemplative guqin plucked pentatonic note with soft attack slide
      const noteIdx = GUQIN_MELODY_INDICES[step % GUQIN_MELODY_INDICES.length];
      const freq = PENTATONIC_HZ[noteIdx];
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const harmGain = ctx.createGain();
      const env = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.985, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.08);

      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, t);
      harmGain.gain.value = 0.12;

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.22, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 2.55);

      osc.connect(env);
      harmonic.connect(harmGain);
      harmGain.connect(env);
      env.connect(dest);
      osc.start(t);
      harmonic.start(t);
      osc.stop(t + 2.65);
      harmonic.stop(t + 2.65);
    } catch {
      // ignore audio scheduling edge cases
    }
  }

  playSfx(kind: SfxKind, sfxVolume: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const vol = Math.max(0.02, Math.max(0, Math.min(1, sfxVolume)) * 0.28);

      if (kind === 'click') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.09);
        g.gain.setValueAtTime(vol * 0.65, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (kind === 'cast') {
        [660, 880, 1174].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          const start = now + i * 0.085;
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(vol * 0.55, start);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.24);
        });
      } else {
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          const start = now + i * 0.11;
          osc.frequency.setValueAtTime(freq, start);
          g.gain.setValueAtTime(vol * 0.6, start);
          g.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.68);
        });
      }
    } catch {
      // ignore audio restrictions
    }
  }
}

function formatFallbackNotice(reason: YouTubeFallbackReason): string | null {
  if (reason === 'unsupported_env') return null;
  if (reason === 'offline') {
    return 'Thiết bị đang ngoại tuyến — đã tự động chuyển sang nhạc thiền tĩnh tâm cục bộ.';
  }
  return 'Không thể kết nối danh sách YouTube — đã chuyển êm sang nhạc thiền tĩnh tâm cục bộ.';
}

export class ZenAudioManager {
  private state: ZenAudioState;
  private listeners = new Set<(s: ZenAudioState) => void>();
  private synth = new BuddhistZenSynth();
  private youtube: YouTubeAudioEngine;
  private localAudioEl: HTMLAudioElement | null = null;
  private localFadeInterval: ReturnType<typeof setInterval> | null = null;
  private sleepTimerHandle: ReturnType<typeof setTimeout> | null = null;
  private gestureBound = false;
  private preferLocalFiles = false;

  constructor(options?: {
    preferLocalFiles?: boolean;
    youtubeReadyTimeoutMs?: number;
    playlistId?: string;
  }) {
    this.preferLocalFiles = Boolean(options?.preferLocalFiles);
    const prefs = loadAudioPrefs();
    const supported = detectAudioSupport();
    const playlistId = options?.playlistId || YOUTUBE_ZEN_PLAYLIST_ID;

    this.state = {
      ...prefs,
      audioSupported: supported,
      preloadMode: 'none',
      activeLayer: prefs.sourceMode === 'youtube' ? 'youtube' : 'synth',
      playlistId,
      currentTrackTitle: DEFAULT_YOUTUBE_TITLE,
      youtubeLoading: false,
      fallbackNotice: null,
      isPlaying: false,
      // Respect Autoplay Policy: if user previously enabled BGM, wait silently for first user gesture
      pendingResume: supported && prefs.bgmEnabled,
      sleepTimerEndsAt: null,
      unlocked: false,
    };

    this.youtube = new YouTubeAudioEngine({
      playlistId,
      initialVolume: prefs.bgmVolume,
      initialShuffle: prefs.shuffle,
      readyTimeoutMs: options?.youtubeReadyTimeoutMs,
      callbacks: {
        onPlaybackStateChange: ({ isPlaying, isLoading }) => {
          if (this.state.activeLayer !== 'youtube' && this.state.sourceMode !== 'youtube') return;
          if (!this.state.bgmEnabled && isPlaying) return;
          this.state = {
            ...this.state,
            activeLayer: 'youtube',
            isPlaying,
            youtubeLoading: isLoading,
            pendingResume: false,
            unlocked: this.state.unlocked || isPlaying,
          };
          this.notifyListeners();
        },
        onTrackTitleChange: (title) => {
          if (!title || title === this.state.currentTrackTitle) return;
          this.state = {
            ...this.state,
            currentTrackTitle: title,
          };
          this.notifyListeners();
        },
        onFallbackRequired: (reason) => {
          if (!this.state.bgmEnabled || this.state.sourceMode !== 'youtube') return;
          const notice = formatFallbackNotice(reason);
          this.startSynthFallback(notice);
        },
      },
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.state.activeLayer === 'synth') {
            this.synth.suspendIfRunning();
          }
          if (this.localAudioEl && !this.localAudioEl.paused) {
            this.localAudioEl.pause();
          }
        } else if (this.state.bgmEnabled && this.state.isPlaying && this.state.unlocked) {
          if (this.state.activeLayer === 'local' && this.localAudioEl) {
            void this.localAudioEl.play().catch(() => {
              this.startSynthFallback(null);
            });
          } else if (this.state.activeLayer === 'synth') {
            this.synth.resumeIfSuspended();
          }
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
        this.startPlayback();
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

  private notifyListeners() {
    for (const fn of this.listeners) fn(this.state);
  }

  private persistAndNotify() {
    if (typeof window !== 'undefined') {
      try {
        const {
          bgmEnabled,
          sfxEnabled,
          ambience,
          bgmVolume,
          sfxVolume,
          sleepTimerMinutes,
          sourceMode,
          shuffle,
        } = this.state;
        localStorage.setItem(
          AUDIO_STORAGE_KEY,
          JSON.stringify({
            bgmEnabled,
            sfxEnabled,
            ambience,
            bgmVolume,
            sfxVolume,
            sleepTimerMinutes,
            sourceMode,
            shuffle,
          }),
        );
      } catch {
        // ignore quota/private mode errors
      }
    }
    this.notifyListeners();
  }

  private stopLocalAudio(smooth = true) {
    if (this.localFadeInterval) {
      clearInterval(this.localFadeInterval);
      this.localFadeInterval = null;
    }
    const el = this.localAudioEl;
    if (!el) return;
    this.localAudioEl = null;

    if (!smooth) {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // ignore
      }
      return;
    }

    const startVol = el.volume;
    let step = 0;
    const totalSteps = 10;
    const timer = setInterval(() => {
      step++;
      try {
        el.volume = Math.max(0, startVol * (1 - step / totalSteps));
        if (step >= totalSteps) {
          clearInterval(timer);
          el.pause();
        }
      } catch {
        clearInterval(timer);
      }
    }, 45);
  }

  private startLocalAudioLayer(track: ZenAmbienceTrack): boolean {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;
    try {
      this.youtube.pause();
      this.stopLocalAudio(false);
      this.synth.stop(true);
      const audio = new Audio();
      audio.preload = 'none';
      audio.loop = true;
      audio.volume = 0;
      audio.src = track.localFilePath;
      this.localAudioEl = audio;

      const onError = () => {
        if (this.localAudioEl === audio && this.state.bgmEnabled) {
          this.stopLocalAudio(false);
          this.startSynthFallback(null);
        }
      };
      audio.addEventListener('error', onError, { once: true });

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        void playPromise.catch(() => onError());
      }

      // Smooth 1.2s fade-in
      const targetVol = Math.max(0, Math.min(1, this.state.bgmVolume));
      let step = 0;
      const steps = 24;
      this.localFadeInterval = setInterval(() => {
        step++;
        if (!this.localAudioEl || this.localAudioEl !== audio) {
          if (this.localFadeInterval) clearInterval(this.localFadeInterval);
          return;
        }
        audio.volume = Math.min(targetVol, (targetVol * step) / steps);
        if (step >= steps && this.localFadeInterval) {
          clearInterval(this.localFadeInterval);
          this.localFadeInterval = null;
        }
      }, 50);

      this.state = {
        ...this.state,
        activeLayer: 'local',
        isPlaying: true,
        youtubeLoading: false,
        pendingResume: false,
        unlocked: true,
      };
      this.armSleepTimerIfConfigured();
      this.persistAndNotify();
      return true;
    } catch {
      return false;
    }
  }

  private startSynthFallback(notice: string | null = null) {
    this.youtube.pause();
    this.stopLocalAudio(false);
    const started = this.synth.start(this.state.ambience, this.state.bgmVolume);
    if (!started) {
      this.state = {
        ...this.state,
        audioSupported: detectAudioSupport(),
        isPlaying: false,
        youtubeLoading: false,
        pendingResume: false,
        fallbackNotice: notice,
      };
      this.persistAndNotify();
      return;
    }
    this.state = {
      ...this.state,
      audioSupported: true,
      activeLayer: 'synth',
      isPlaying: true,
      youtubeLoading: false,
      pendingResume: false,
      fallbackNotice: notice,
      unlocked: true,
    };
    this.armSleepTimerIfConfigured();
    this.persistAndNotify();
  }

  private startYouTubeLayer() {
    this.stopLocalAudio(true);
    this.synth.stop(true);
    this.youtube.setVolume(this.state.bgmVolume);
    this.youtube.setShuffle(this.state.shuffle);

    if (!canMountYouTubeIframe()) {
      this.startSynthFallback(null);
      return;
    }

    this.state = {
      ...this.state,
      audioSupported: true,
      activeLayer: 'youtube',
      youtubeLoading: !this.youtube.isLoaded(),
      fallbackNotice: null,
      pendingResume: false,
      unlocked: true,
    };
    this.armSleepTimerIfConfigured();
    this.persistAndNotify();

    // Invokes lazy-load of YouTube IFrame API on first play (0 KB loaded beforehand)
    this.youtube.play();
  }

  private startPlayback() {
    if (this.state.sourceMode === 'youtube') {
      this.startYouTubeLayer();
      return;
    }
    if (this.preferLocalFiles) {
      const track =
        ZEN_AMBIENCE_LIST.find((t) => t.id === this.state.ambience) ?? ZEN_AMBIENCE_LIST[0];
      if (this.startLocalAudioLayer(track)) return;
    }
    this.startSynthFallback(null);
  }

  private clearSleepTimerHandle() {
    if (this.sleepTimerHandle) {
      clearTimeout(this.sleepTimerHandle);
      this.sleepTimerHandle = null;
    }
  }

  private armSleepTimerIfConfigured() {
    this.clearSleepTimerHandle();
    const mins = this.state.sleepTimerMinutes;
    if (mins <= 0 || !this.state.bgmEnabled) {
      if (this.state.sleepTimerEndsAt !== null) {
        this.state = { ...this.state, sleepTimerEndsAt: null };
      }
      return;
    }
    const ms = mins * 60 * 1000;
    this.state = { ...this.state, sleepTimerEndsAt: Date.now() + ms };
    this.sleepTimerHandle = setTimeout(() => {
      this.sleepTimerHandle = null;
      this.youtube.pause();
      this.stopLocalAudio(true);
      this.synth.stop(true);
      this.state = {
        ...this.state,
        bgmEnabled: false,
        isPlaying: false,
        youtubeLoading: false,
        pendingResume: false,
        sleepTimerMinutes: 0,
        sleepTimerEndsAt: null,
      };
      this.persistAndNotify();
    }, ms);
  }

  setBgmEnabled(enabled: boolean) {
    const supported = detectAudioSupport();
    if (!supported && enabled) {
      this.state = {
        ...this.state,
        audioSupported: false,
        bgmEnabled: false,
        isPlaying: false,
        youtubeLoading: false,
        pendingResume: false,
      };
      this.persistAndNotify();
      return;
    }

    this.state = {
      ...this.state,
      audioSupported: supported,
      bgmEnabled: enabled,
      pendingResume: false,
      isPlaying: enabled ? this.state.isPlaying : false,
      youtubeLoading: enabled ? this.state.youtubeLoading : false,
    };

    if (enabled) {
      this.startPlayback();
    } else {
      this.clearSleepTimerHandle();
      this.youtube.pause();
      this.stopLocalAudio(true);
      this.synth.stop(true);
      this.state = { ...this.state, sleepTimerEndsAt: null };
      this.persistAndNotify();
    }
  }

  setSourceMode(mode: AudioSourceMode) {
    const normalized = normalizeSourceMode(mode);
    const wasEnabled = this.state.bgmEnabled;
    this.state = {
      ...this.state,
      sourceMode: normalized,
      fallbackNotice: null,
      activeLayer: normalized === 'youtube' ? 'youtube' : 'synth',
    };
    if (wasEnabled && detectAudioSupport()) {
      this.startPlayback();
    } else {
      this.persistAndNotify();
    }
  }

  nextTrack() {
    if (this.state.activeLayer === 'youtube' && this.state.sourceMode === 'youtube') {
      if (!this.state.bgmEnabled) {
        this.setBgmEnabled(true);
        return;
      }
      this.youtube.nextTrack();
      return;
    }
    const curIdx = ZEN_AMBIENCE_LIST.findIndex((t) => t.id === this.state.ambience);
    const nextIdx = (curIdx + 1) % ZEN_AMBIENCE_LIST.length;
    this.setAmbience(ZEN_AMBIENCE_LIST[nextIdx].id);
  }

  previousTrack() {
    if (this.state.activeLayer === 'youtube' && this.state.sourceMode === 'youtube') {
      if (!this.state.bgmEnabled) {
        this.setBgmEnabled(true);
        return;
      }
      this.youtube.previousTrack();
      return;
    }
    const curIdx = ZEN_AMBIENCE_LIST.findIndex((t) => t.id === this.state.ambience);
    const prevIdx = (curIdx - 1 + ZEN_AMBIENCE_LIST.length) % ZEN_AMBIENCE_LIST.length;
    this.setAmbience(ZEN_AMBIENCE_LIST[prevIdx].id);
  }

  toggleShuffle() {
    const next = !this.state.shuffle;
    this.state = { ...this.state, shuffle: next };
    this.youtube.setShuffle(next);
    this.persistAndNotify();
  }

  clearFallbackNotice() {
    if (this.state.fallbackNotice !== null) {
      this.state = { ...this.state, fallbackNotice: null };
      this.notifyListeners();
    }
  }

  setSfxEnabled(enabled: boolean) {
    this.state = { ...this.state, sfxEnabled: enabled };
    this.persistAndNotify();
    if (enabled) this.playSfx('click');
  }

  setAmbience(ambience: ZenAmbienceId) {
    const normalized = normalizeAmbienceId(ambience);
    this.state = {
      ...this.state,
      ambience: normalized,
      sourceMode: 'local_synth',
      fallbackNotice: null,
    };
    if (this.state.bgmEnabled && detectAudioSupport()) {
      this.startPlayback();
    } else {
      this.persistAndNotify();
    }
  }

  setBgmVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.36));
    this.state = { ...this.state, bgmVolume: clamped };
    this.youtube.setVolume(clamped);
    if (this.state.bgmEnabled && this.state.isPlaying) {
      if (this.state.activeLayer === 'local' && this.localAudioEl) {
        this.localAudioEl.volume = clamped;
      } else if (this.state.activeLayer === 'synth') {
        this.synth.setVolume(clamped);
      }
    }
    this.persistAndNotify();
  }

  setSfxVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
    this.state = { ...this.state, sfxVolume: clamped };
    this.persistAndNotify();
  }

  setSleepTimer(minutes: SleepTimerMinutes) {
    const valid = normalizeSleepTimerMinutes(minutes);
    this.state = {
      ...this.state,
      sleepTimerMinutes: valid,
      sleepTimerEndsAt: valid > 0 && this.state.bgmEnabled ? Date.now() + valid * 60 * 1000 : null,
    };
    this.armSleepTimerIfConfigured();
    this.persistAndNotify();
  }

  playSfx(kind: SfxKind) {
    if (!this.state.sfxEnabled || getAudioContextCtor() === null) return;
    this.synth.playSfx(kind, this.state.sfxVolume);
  }

  destroy() {
    this.clearSleepTimerHandle();
    this.youtube.destroy();
    this.stopLocalAudio(false);
    this.synth.stop(false);
  }
}

export const zenAudioManager = new ZenAudioManager();
