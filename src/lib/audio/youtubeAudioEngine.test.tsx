import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  YOUTUBE_IFRAME_API_SRC,
  YOUTUBE_ZEN_PLAYLIST_ID,
  YOUTUBE_ZEN_PLAYLIST_URL,
  YouTubeAudioEngine,
  hasYouTubeApiScript,
  type YTPlayerConfig,
  type YTPlayerInstance,
} from './youtubeAudioEngine';
import { AUDIO_STORAGE_KEY, ZenAudioManager } from './zenAudioManager';

/** Minimal DOM harness so we can verify exact script lazy-load, 1×1 hidden container styles & YT.Player hooks in Vitest Node env. */
interface FakeElement {
  tagName: string;
  id: string;
  src: string;
  async: boolean;
  attrs: Record<string, string>;
  style: Record<string, string>;
  children: FakeElement[];
  parent: FakeElement | null;
  onerror: (() => void) | null;
  setAttribute: (k: string, v: string) => void;
  getAttribute: (k: string) => string | null;
  appendChild: (child: FakeElement) => FakeElement;
  remove: () => void;
  readonly firstElementChild: FakeElement | null;
}

function createFakeElement(tag: string): FakeElement {
  const el: FakeElement = {
    tagName: tag.toUpperCase(),
    id: '',
    src: '',
    async: false,
    attrs: {},
    style: {},
    children: [],
    parent: null,
    onerror: null,
    setAttribute(k: string, v: string) {
      this.attrs[k] = v;
    },
    getAttribute(k: string) {
      return this.attrs[k] ?? null;
    },
    appendChild(child: FakeElement) {
      child.parent = this;
      this.children.push(child);
      return child;
    },
    remove() {
      if (!this.parent) return;
      this.parent.children = this.parent.children.filter((c) => c !== this);
      this.parent = null;
    },
    get firstElementChild() {
      return this.children[0] ?? null;
    },
  };
  return el;
}

function createFakeDocument() {
  const head = createFakeElement('head');
  const body = createFakeElement('body');
  const listeners = new Map<string, Array<() => void>>();

  const findScripts = (): FakeElement[] =>
    [...head.children, ...body.children].filter((c) => c.tagName === 'SCRIPT');

  return {
    head,
    body,
    hidden: false,
    createElement: (tag: string) => createFakeElement(tag),
    querySelector: (selector: string) => {
      if (selector.includes('youtube.com/iframe_api')) {
        return (
          findScripts().find(
            (s) =>
              s.getAttribute('data-chudich-yt-api') === 'true' ||
              s.src.includes('youtube.com/iframe_api'),
          ) ?? null
        );
      }
      return null;
    },
    addEventListener: (ev: string, fn: () => void) => {
      const list = listeners.get(ev) ?? [];
      list.push(fn);
      listeners.set(ev, list);
    },
    removeEventListener: vi.fn(),
    getScripts: findScripts,
  };
}

class MockAudioParam {
  value = 0;
  setValueAtTime(v: number) {
    this.value = v;
  }
  linearRampToValueAtTime(v: number) {
    this.value = v;
  }
  exponentialRampToValueAtTime(v: number) {
    this.value = v;
  }
  setTargetAtTime(v: number) {
    this.value = v;
  }
  cancelScheduledValues() {}
}

class MockAudioNode {
  connect() {
    return this;
  }
  disconnect() {}
}

class MockAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 44100;
  destination = new MockAudioNode();
  createGain() {
    return Object.assign(new MockAudioNode(), { gain: new MockAudioParam() });
  }
  createOscillator() {
    return Object.assign(new MockAudioNode(), {
      type: 'sine',
      frequency: new MockAudioParam(),
      start() {},
      stop() {},
    });
  }
  createBiquadFilter() {
    return Object.assign(new MockAudioNode(), {
      type: 'lowpass',
      frequency: new MockAudioParam(),
      Q: new MockAudioParam(),
    });
  }
  createDynamicsCompressor() {
    return Object.assign(new MockAudioNode(), {
      threshold: new MockAudioParam(),
      ratio: new MockAudioParam(),
    });
  }
  async resume() {
    this.state = 'running';
  }
  async suspend() {
    this.state = 'suspended';
  }
}

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('YouTube Playlist Background Audio Engine & BuddhistZenSynth Fallback', () => {
  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  const origLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (origWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      Object.defineProperty(globalThis, 'window', { value: origWindow, configurable: true, writable: true });
    }
    if (origDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    } else {
      Object.defineProperty(globalThis, 'document', { value: origDocument, configurable: true, writable: true });
    }
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: origLocalStorage,
        configurable: true,
        writable: true,
      });
    }
  });

  it('1. Configures exact Playlist ID PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG and loads 0 KB YouTube script until first play', () => {
    expect(YOUTUBE_ZEN_PLAYLIST_ID).toBe('PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG');
    expect(YOUTUBE_ZEN_PLAYLIST_URL).toContain(YOUTUBE_ZEN_PLAYLIST_ID);

    const fakeDoc = createFakeDocument();
    const fakeWin: Record<string, unknown> = {
      AudioContext: MockAudioContext,
      location: { origin: 'https://chudich.example' },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', { value: fakeWin, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: fakeDoc, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });

    // Instantiating manager MUST NOT inject YouTube script (0 KB initial load)
    const manager = new ZenAudioManager();
    expect(manager.getState().playlistId).toBe('PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG');
    expect(manager.getState().sourceMode).toBe('youtube');
    expect(hasYouTubeApiScript()).toBe(false);
    expect(fakeDoc.getScripts()).toHaveLength(0);

    // First user click Play injects YouTube IFrame API script lazily
    manager.setBgmEnabled(true);
    expect(hasYouTubeApiScript()).toBe(true);
    expect(fakeDoc.getScripts()).toHaveLength(1);
    expect(fakeDoc.getScripts()[0].src).toBe(YOUTUBE_IFRAME_API_SRC);

    manager.destroy();
  });

  it('2. Mounts 1x1 audible container (never display:none/visibility:hidden), passes exact playerVars & controls play/next/prev/volume/shuffle/title/timer', () => {
    const fakeDoc = createFakeDocument();
    const storage = createMemoryStorage();
    const capturedConfigs: YTPlayerConfig[] = [];
    let trackIndex = 0;
    const trackTitles = [
      'Nhạc Thiền Tĩnh Tâm Phật Giáo — Hoa Sen An Lạc',
      'Tiếng Chuông Chùa — Thư Giãn Tĩnh Lặng',
    ];

    const mockPlayer: YTPlayerInstance = {
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      nextVideo: vi.fn(() => {
        trackIndex = (trackIndex + 1) % trackTitles.length;
        capturedConfigs[0]?.events.onStateChange?.({ data: 1, target: mockPlayer });
      }),
      previousVideo: vi.fn(() => {
        trackIndex = (trackIndex - 1 + trackTitles.length) % trackTitles.length;
        capturedConfigs[0]?.events.onStateChange?.({ data: 1, target: mockPlayer });
      }),
      setVolume: vi.fn(),
      unMute: vi.fn(),
      setLoop: vi.fn(),
      setShuffle: vi.fn(),
      getVideoData: vi.fn(() => ({ title: trackTitles[trackIndex] })),
      destroy: vi.fn(),
    };

    const fakeWin: Record<string, unknown> = {
      AudioContext: MockAudioContext,
      location: { origin: 'https://chudich.example' },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', { value: fakeWin, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: fakeDoc, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });

    const manager = new ZenAudioManager();
    manager.setBgmEnabled(true);

    // Simulate YouTube script arriving & calling window.onYouTubeIframeAPIReady()
    fakeWin.YT = {
      Player: vi.fn(function (_el: unknown, cfg: YTPlayerConfig) {
        capturedConfigs.push(cfg);
        return mockPlayer;
      }),
    };
    (fakeWin.onYouTubeIframeAPIReady as () => void)();

    // Verify 1×1 hidden-but-audible host container rules (iOS Safari / Chrome compatibility)
    const host = fakeDoc.body.children.find((el) => el.id === 'chudich-yt-zen-host');
    expect(host).toBeDefined();
    expect(host?.style.width).toBe('1px');
    expect(host?.style.height).toBe('1px');
    expect(host?.style.opacity).toBe('0.01');
    expect(host?.style.pointerEvents).toBe('none');
    expect(host?.style.display).not.toBe('none');
    expect(host?.style.visibility).not.toBe('hidden');

    // Verify exact YouTube playerVars
    const capturedConfig = capturedConfigs[0];
    expect(capturedConfig).toBeDefined();
    expect(capturedConfig.playerVars).toMatchObject({
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      rel: 0,
      playsinline: 1,
      loop: 1,
      listType: 'playlist',
      list: 'PLwonzR5OvCnoiImKO9TPhwGnk3qf0TNPG',
    });

    // Fire onReady
    capturedConfig.events.onReady?.({ target: mockPlayer });
    expect(mockPlayer.playVideo).toHaveBeenCalledTimes(1);
    expect(mockPlayer.setLoop).toHaveBeenCalledWith(true);
    expect(manager.getState().isPlaying).toBe(true);
    expect(manager.getState().activeLayer).toBe('youtube');
    expect(manager.getState().currentTrackTitle).toBe(trackTitles[0]);

    // Next / Previous / Volume / Shuffle
    manager.nextTrack();
    expect(mockPlayer.nextVideo).toHaveBeenCalledTimes(1);
    expect(manager.getState().currentTrackTitle).toBe(trackTitles[1]);

    manager.previousTrack();
    expect(mockPlayer.previousVideo).toHaveBeenCalledTimes(1);
    expect(manager.getState().currentTrackTitle).toBe(trackTitles[0]);

    manager.setBgmVolume(0.74);
    expect(mockPlayer.setVolume).toHaveBeenCalledWith(74);

    manager.toggleShuffle();
    expect(manager.getState().shuffle).toBe(true);
    expect(mockPlayer.setShuffle).toHaveBeenCalledWith(true);

    const saved = JSON.parse(storage.getItem(AUDIO_STORAGE_KEY) || '{}') as Record<string, unknown>;
    expect(saved.sourceMode).toBe('youtube');
    expect(saved.shuffle).toBe(true);
    expect(saved.bgmVolume).toBeCloseTo(0.74, 2);

    // Sleep timer auto-pauses YouTube player cleanly
    manager.setSleepTimer(15);
    vi.advanceTimersByTime(15 * 60 * 1000 + 50);
    expect(mockPlayer.pauseVideo).toHaveBeenCalled();
    expect(manager.getState().isPlaying).toBe(false);
    expect(manager.getState().bgmEnabled).toBe(false);

    manager.destroy();
  });

  it('3. Automatically falls back smoothly to BuddhistZenSynth when YouTube script is blocked or fires onError', () => {
    const fakeDoc = createFakeDocument();
    const fakeWin: Record<string, unknown> = {
      AudioContext: MockAudioContext,
      location: { origin: 'https://chudich.example' },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', { value: fakeWin, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: fakeDoc, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });

    // Case A: Script blocked by AdBlock / network -> script.onerror
    const managerA = new ZenAudioManager();
    managerA.setBgmEnabled(true);
    const script = fakeDoc.getScripts()[0];
    expect(script).toBeDefined();
    script.onerror?.();

    expect(managerA.getState().activeLayer).toBe('synth');
    expect(managerA.getState().isPlaying).toBe(true);
    expect(managerA.getState().fallbackNotice).toContain('nhạc thiền tĩnh tâm cục bộ');
    managerA.destroy();

    // Case B: YouTube player fires fatal onError (e.g. error code 5 HTML5 / unavailable playlist)
    const capturedErrorCfgs: YTPlayerConfig[] = [];
    const mockPlayer: YTPlayerInstance = {
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      nextVideo: vi.fn(),
      previousVideo: vi.fn(),
      setVolume: vi.fn(),
      destroy: vi.fn(),
    };
    fakeWin.YT = {
      Player: vi.fn(function (_el: unknown, cfg: YTPlayerConfig) {
        capturedErrorCfgs.push(cfg);
        return mockPlayer;
      }),
    };

    const managerB = new ZenAudioManager();
    managerB.setBgmEnabled(true);
    expect(capturedErrorCfgs[0]).toBeDefined();
    capturedErrorCfgs[0].events.onError?.({ data: 5, target: mockPlayer });

    expect(managerB.getState().activeLayer).toBe('synth');
    expect(managerB.getState().isPlaying).toBe(true);
    expect(managerB.getState().fallbackNotice).toBeTruthy();
    managerB.destroy();

    // Case C: Silent AdBlock timeout triggers fallback cleanly
    const onFallback = vi.fn();
    delete fakeWin.YT;
    const engineC = new YouTubeAudioEngine({
      readyTimeoutMs: 500,
      callbacks: { onFallbackRequired: onFallback },
    });
    engineC.play();
    vi.advanceTimersByTime(600);
    expect(onFallback).toHaveBeenCalledWith('load_timeout');
    engineC.destroy();
  });
});
