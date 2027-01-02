/**
 * Lazy-Loaded YouTube IFrame Player API Background Audio Engine.
 *
 * Configured for the curated Buddhist Zen YouTube Playlist (`PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG`):
 * - Strictly 0 KB loaded on initial page load: injects `https://www.youtube.com/iframe_api` ONLY on first user Play click.
 * - Cross-device audio compliance (PC, iOS Safari, Android Chrome):
 *     * Mounts the hidden player inside a `1px × 1px`, `opacity: 0.01`, `pointer-events: none` fixed container
 *       (NEVER `display: none` or `visibility: hidden`, which causes iOS/Chrome to suspend audio).
 *     * Triggers `playVideo()` strictly in response to user gestures (`autoplay: 0`, `playsinline: 1`).
 * - Graceful automatic fallback: detects offline mode, AdBlock/blocked script load, ready timeout,
 *   or unplayable playlist errors and notifies `onFallbackRequired` so `ZenAudioManager` switches
 *   seamlessly to `BuddhistZenSynth` without throwing or showing raw technical errors.
 */

export const YOUTUBE_ZEN_PLAYLIST_ID = 'PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG';
export const YOUTUBE_ZEN_PLAYLIST_URL =
  'https://youtube.com/playlist?list=PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG&si=h6i5Hq5E_-MEAGdL';
export const YOUTUBE_IFRAME_API_SRC = 'https://www.youtube.com/iframe_api';

export interface YTVideoData {
  title?: string;
  video_id?: string;
  author?: string;
}

export interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo?: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  setVolume: (volumePercent: number) => void;
  unMute?: () => void;
  mute?: () => void;
  setLoop?: (loopPlaylists: boolean) => void;
  setShuffle?: (shufflePlaylist: boolean) => void;
  getVideoData?: () => YTVideoData | undefined;
  getPlayerState?: () => number;
  destroy?: () => void;
}

export interface YTPlayerVars {
  autoplay: 0 | 1;
  controls: 0 | 1;
  disablekb: 0 | 1;
  fs: 0 | 1;
  rel: 0 | 1;
  playsinline: 0 | 1;
  loop: 0 | 1;
  listType: 'playlist';
  list: string;
  origin?: string;
}

export interface YTPlayerConfig {
  height: string;
  width: string;
  playerVars: YTPlayerVars;
  events: {
    onReady?: (event: { target: YTPlayerInstance }) => void;
    onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
    onError?: (event: { data: number; target: YTPlayerInstance }) => void;
  };
}

export interface YTNamespace {
  Player: new (element: HTMLElement | string, config: YTPlayerConfig) => YTPlayerInstance;
  PlayerState?: {
    UNSTARTED: -1;
    ENDED: 0;
    PLAYING: 1;
    PAUSED: 2;
    BUFFERING: 3;
    CUED: 5;
  };
}

interface WindowWithYT extends Window {
  YT?: YTNamespace;
  onYouTubeIframeAPIReady?: () => void;
}

export type YouTubeFallbackReason =
  | 'unsupported_env'
  | 'offline'
  | 'script_blocked'
  | 'load_timeout'
  | 'player_error';

export interface YouTubeAudioCallbacks {
  onPlaybackStateChange?: (state: { isPlaying: boolean; isLoading: boolean }) => void;
  onTrackTitleChange?: (title: string) => void;
  onFallbackRequired?: (reason: YouTubeFallbackReason) => void;
}

export interface YouTubeAudioEngineOptions {
  playlistId?: string;
  initialVolume?: number; // 0..1
  initialShuffle?: boolean;
  readyTimeoutMs?: number;
  callbacks?: YouTubeAudioCallbacks;
}

const YT_STATE_ENDED = 0;
const YT_STATE_PLAYING = 1;
const YT_STATE_PAUSED = 2;
const YT_STATE_BUFFERING = 3;

export function hasYouTubeApiScript(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('script[data-chudich-yt-api="true"], script[src*="youtube.com/iframe_api"]'));
}

export function canMountYouTubeIframe(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.body) {
    return false;
  }
  return true;
}

export class YouTubeAudioEngine {
  readonly playlistId: string;
  private player: YTPlayerInstance | null = null;
  private hostContainer: HTMLDivElement | null = null;
  private isReady = false;
  private isInitializing = false;
  private wantPlaying = false;
  private volume01: number;
  private shuffle: boolean;
  private currentTitle = '';
  private consecutiveErrors = 0;
  private readyTimeoutHandle: ReturnType<typeof setTimeout> | null = null;
  private readonly readyTimeoutMs: number;
  private readonly callbacks: YouTubeAudioCallbacks;

  constructor(options?: YouTubeAudioEngineOptions) {
    this.playlistId = options?.playlistId || YOUTUBE_ZEN_PLAYLIST_ID;
    this.volume01 = Math.max(0, Math.min(1, options?.initialVolume ?? 0.36));
    this.shuffle = Boolean(options?.initialShuffle);
    this.readyTimeoutMs = options?.readyTimeoutMs ?? 8500;
    this.callbacks = options?.callbacks ?? {};
  }

  isLoaded(): boolean {
    return this.isReady && this.player !== null;
  }

  getCurrentTitle(): string {
    if (this.player && typeof this.player.getVideoData === 'function') {
      try {
        const title = this.player.getVideoData()?.title?.trim();
        if (title) {
          this.currentTitle = title;
        }
      } catch {
        // ignore transient YouTube iframe postMessage timing errors
      }
    }
    return this.currentTitle;
  }

  play(): boolean {
    if (!canMountYouTubeIframe()) {
      this.triggerFallback('unsupported_env');
      return false;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.triggerFallback('offline');
      return false;
    }

    this.wantPlaying = true;
    this.consecutiveErrors = 0;

    if (this.isReady && this.player) {
      try {
        this.applyVolumeToPlayer();
        this.player.playVideo();
        this.callbacks.onPlaybackStateChange?.({ isPlaying: true, isLoading: false });
        this.refreshTrackTitle();
        return true;
      } catch {
        this.triggerFallback('player_error');
        return false;
      }
    }

    this.callbacks.onPlaybackStateChange?.({ isPlaying: false, isLoading: true });
    this.ensureApiAndMountPlayer();
    return true;
  }

  pause() {
    this.wantPlaying = false;
    this.clearReadyTimeout();
    if (this.player && this.isReady) {
      try {
        this.player.pauseVideo();
      } catch {
        // ignore
      }
    }
    this.callbacks.onPlaybackStateChange?.({ isPlaying: false, isLoading: false });
  }

  nextTrack() {
    if (!this.player || !this.isReady) return;
    try {
      this.wantPlaying = true;
      this.player.nextVideo();
      this.refreshTrackTitle();
    } catch {
      // ignore
    }
  }

  previousTrack() {
    if (!this.player || !this.isReady) return;
    try {
      this.wantPlaying = true;
      this.player.previousVideo();
      this.refreshTrackTitle();
    } catch {
      // ignore
    }
  }

  setVolume(volume01: number) {
    this.volume01 = Math.max(0, Math.min(1, Number.isFinite(volume01) ? volume01 : 0.36));
    this.applyVolumeToPlayer();
  }

  setShuffle(enabled: boolean) {
    this.shuffle = Boolean(enabled);
    if (this.player && this.isReady && typeof this.player.setShuffle === 'function') {
      try {
        this.player.setShuffle(this.shuffle);
      } catch {
        // ignore
      }
    }
  }

  destroy() {
    this.wantPlaying = false;
    this.isReady = false;
    this.isInitializing = false;
    this.clearReadyTimeout();
    if (this.player) {
      try {
        this.player.destroy?.();
      } catch {
        // ignore
      }
      this.player = null;
    }
    if (this.hostContainer) {
      try {
        this.hostContainer.remove();
      } catch {
        // ignore
      }
      this.hostContainer = null;
    }
  }

  private applyVolumeToPlayer() {
    if (!this.player || !this.isReady) return;
    try {
      const pct = Math.round(this.volume01 * 100);
      this.player.setVolume(pct);
      if (pct > 0) {
        this.player.unMute?.();
      }
    } catch {
      // ignore
    }
  }

  private refreshTrackTitle() {
    const title = this.getCurrentTitle();
    if (title) {
      this.callbacks.onTrackTitleChange?.(title);
    }
  }

  private clearReadyTimeout() {
    if (this.readyTimeoutHandle) {
      clearTimeout(this.readyTimeoutHandle);
      this.readyTimeoutHandle = null;
    }
  }

  private triggerFallback(reason: YouTubeFallbackReason) {
    this.destroy();
    this.callbacks.onPlaybackStateChange?.({ isPlaying: false, isLoading: false });
    this.callbacks.onFallbackRequired?.(reason);
  }

  private ensureApiAndMountPlayer() {
    if (this.isInitializing || this.isReady) return;
    if (!canMountYouTubeIframe()) {
      this.triggerFallback('unsupported_env');
      return;
    }

    this.isInitializing = true;
    const win = window as WindowWithYT;

    // Guard against silent script block (AdBlock / firewall)
    this.clearReadyTimeout();
    this.readyTimeoutHandle = setTimeout(() => {
      if (!this.isReady && this.wantPlaying) {
        this.triggerFallback('load_timeout');
      }
    }, this.readyTimeoutMs);

    if (win.YT && typeof win.YT.Player === 'function') {
      this.mountPlayer(win.YT);
      return;
    }

    // Chain any existing YouTube ready handler cleanly
    const prevReady = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // ignore third-party callback error
      }
      if (win.YT && typeof win.YT.Player === 'function' && !this.player && this.isInitializing) {
        this.mountPlayer(win.YT);
      }
    };

    if (!hasYouTubeApiScript()) {
      try {
        const script = document.createElement('script');
        script.src = YOUTUBE_IFRAME_API_SRC;
        script.async = true;
        script.setAttribute('data-chudich-yt-api', 'true');
        script.onerror = () => {
          if (!this.isReady && this.wantPlaying) {
            this.triggerFallback('script_blocked');
          }
        };
        const target = document.head || document.body;
        target.appendChild(script);
      } catch {
        this.triggerFallback('script_blocked');
      }
    }
  }

  private mountPlayer(YT: YTNamespace) {
    if (!canMountYouTubeIframe()) {
      this.triggerFallback('unsupported_env');
      return;
    }

    try {
      // Hidden-but-audible 1×1 container: NEVER uses display:none or visibility:hidden (iOS Safari / Chrome audio policy)
      if (!this.hostContainer) {
        const host = document.createElement('div');
        host.id = 'chudich-yt-zen-host';
        host.setAttribute('aria-hidden', 'true');
        host.setAttribute('data-export-ignore', 'true');
        host.style.position = 'fixed';
        host.style.right = '0';
        host.style.bottom = '0';
        host.style.width = '1px';
        host.style.height = '1px';
        host.style.opacity = '0.01';
        host.style.pointerEvents = 'none';
        host.style.overflow = 'hidden';
        host.style.zIndex = '-1';
        const innerSlot = document.createElement('div');
        host.appendChild(innerSlot);
        document.body.appendChild(host);
        this.hostContainer = host;
      }

      const mountTarget = (this.hostContainer.firstElementChild as HTMLElement) || this.hostContainer;
      const origin =
        typeof window !== 'undefined' &&
        window.location &&
        typeof window.location.origin === 'string' &&
        window.location.origin.startsWith('http')
          ? window.location.origin
          : undefined;

      const playerVars: YTPlayerVars = {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        rel: 0,
        playsinline: 1,
        loop: 1,
        listType: 'playlist',
        list: this.playlistId,
        ...(origin ? { origin } : {}),
      };

      this.player = new YT.Player(mountTarget, {
        height: '1',
        width: '1',
        playerVars,
        events: {
          onReady: (ev) => {
            this.isReady = true;
            this.isInitializing = false;
            this.clearReadyTimeout();
            this.player = ev.target || this.player;
            try {
              this.player?.setLoop?.(true);
              this.applyVolumeToPlayer();
              if (this.shuffle) {
                this.player?.setShuffle?.(true);
              }
              this.refreshTrackTitle();
              if (this.wantPlaying) {
                this.player?.playVideo();
                this.callbacks.onPlaybackStateChange?.({ isPlaying: true, isLoading: false });
              } else {
                this.callbacks.onPlaybackStateChange?.({ isPlaying: false, isLoading: false });
              }
            } catch {
              this.triggerFallback('player_error');
            }
          },
          onStateChange: (ev) => {
            this.refreshTrackTitle();
            if (ev.data === YT_STATE_PLAYING) {
              this.consecutiveErrors = 0;
              this.callbacks.onPlaybackStateChange?.({ isPlaying: true, isLoading: false });
            } else if (ev.data === YT_STATE_PAUSED) {
              this.callbacks.onPlaybackStateChange?.({ isPlaying: false, isLoading: false });
            } else if (ev.data === YT_STATE_BUFFERING) {
              this.callbacks.onPlaybackStateChange?.({
                isPlaying: this.wantPlaying,
                isLoading: true,
              });
            } else if (ev.data === YT_STATE_ENDED && this.wantPlaying) {
              try {
                this.player?.nextVideo();
              } catch {
                // ignore
              }
            }
          },
          onError: (ev) => {
            this.consecutiveErrors += 1;
            const code = ev.data;
            const isSingleVideoRestriction = code === 100 || code === 101 || code === 150;
            if (isSingleVideoRestriction && this.consecutiveErrors === 1 && this.isReady && this.wantPlaying) {
              try {
                this.player?.nextVideo();
                return;
              } catch {
                // fall through to full fallback
              }
            }
            if (this.wantPlaying || !this.isReady) {
              this.triggerFallback('player_error');
            }
          },
        },
      });
    } catch {
      this.triggerFallback('player_error');
    }
  }
}
