import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AUDIO_STORAGE_KEY,
  BuddhistZenSynth,
  SLEEP_TIMER_OPTIONS,
  ZEN_AMBIENCE_LIST,
  ZenAudioManager,
  normalizeAmbienceId,
  type ZenAmbienceId,
} from './zenAudioManager';
import { AudioProvider } from '@/contexts/AudioContext';
import { SoundControlBar } from '@/components/audio/SoundControlBar';
import {
  RoyalCornerFiligree,
  RoyalPageBackdropWatermark,
  ThienBanMandalaWatermark,
  TuongVanCornerWatermark,
} from '@/components/ui/RoyalWatermarks';

/**
 * Lightweight deterministic Web Audio API mock for testing `BuddhistZenSynth`
 * & `ZenAudioManager` without native audio hardware.
 */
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
  cancelScheduledValues() {
    // no-op
  }
}

class MockAudioNode {
  connect() {
    return this;
  }
  disconnect() {
    // no-op
  }
}

class MockGainNode extends MockAudioNode {
  gain = new MockAudioParam();
}

class MockOscillatorNode extends MockAudioNode {
  type: OscillatorType = 'sine';
  frequency = new MockAudioParam();
  start() {}
  stop() {}
}

class MockFilterNode extends MockAudioNode {
  type: BiquadFilterType = 'lowpass';
  frequency = new MockAudioParam();
  Q = new MockAudioParam();
}

class MockCompressorNode extends MockAudioNode {
  threshold = new MockAudioParam();
  ratio = new MockAudioParam();
}

class MockBufferSourceNode extends MockAudioNode {
  buffer: unknown = null;
  loop = false;
  start() {}
  stop() {}
}

class MockAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  sampleRate = 44100;
  destination = new MockAudioNode();
  resumeCalls = 0;
  suspendCalls = 0;

  createGain() {
    return new MockGainNode();
  }
  createOscillator() {
    return new MockOscillatorNode();
  }
  createBiquadFilter() {
    return new MockFilterNode();
  }
  createDynamicsCompressor() {
    return new MockCompressorNode();
  }
  createBuffer(_channels: number, length: number) {
    return {
      getChannelData: () => new Float32Array(length),
    };
  }
  createBufferSource() {
    return new MockBufferSourceNode();
  }
  async resume() {
    this.resumeCalls++;
    this.state = 'running';
  }
  async suspend() {
    this.suspendCalls++;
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

describe('Buddhist Zen Meditation Audio & Hidden Royal Watermarks', () => {
  const origWindow = globalThis.window;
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

  it('1. Exposes all 4 Buddhist Zen meditation spaces, sleep timer presets & migrates legacy ambience IDs', () => {
    expect(ZEN_AMBIENCE_LIST).toHaveLength(4);
    expect(ZEN_AMBIENCE_LIST.map((t) => t.id)).toEqual([
      'chuong_chua',
      'chuong_xoay',
      'hoi_tho_hoa_sen',
      'co_cam_thien',
    ]);
    expect(ZEN_AMBIENCE_LIST[0].label).toContain('Chuông Chùa');
    expect(ZEN_AMBIENCE_LIST[1].label).toContain('Chuông Xoay');
    expect(ZEN_AMBIENCE_LIST[2].label).toContain('Hơi Thở Hoa Sen');
    expect(ZEN_AMBIENCE_LIST[3].label).toContain('Cổ Cầm');

    expect(SLEEP_TIMER_OPTIONS.map((o) => o.minutes)).toEqual([15, 30, 60, 0]);

    // Legacy localStorage IDs migrate seamlessly
    expect(normalizeAmbienceId('co_cam')).toBe('co_cam_thien');
    expect(normalizeAmbienceId('sao_truc')).toBe('hoi_tho_hoa_sen');
    expect(normalizeAmbienceId('nhac_thien')).toBe('chuong_xoay');
    expect(normalizeAmbienceId('unknown_value')).toBe('chuong_chua');
  });

  it('2. Switches cleanly across all 4 Buddhist Zen tracks, adjusts volume, persists to localStorage & auto-stops on Sleep Timer', () => {
    const storage = createMemoryStorage();
    const fakeWindow = {
      AudioContext: MockAudioContext,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });

    const manager = new ZenAudioManager();
    expect(manager.getState().audioSupported).toBe(true);
    expect(manager.getState().isPlaying).toBe(false);

    // Enable playback & cycle across all 4 Buddhist meditation tracks
    manager.setBgmEnabled(true);
    expect(manager.getState().isPlaying).toBe(true);
    expect(manager.getState().activeLayer).toBe('synth');

    const tracks: ZenAmbienceId[] = [
      'chuong_chua',
      'chuong_xoay',
      'hoi_tho_hoa_sen',
      'co_cam_thien',
    ];
    for (const track of tracks) {
      manager.setAmbience(track);
      expect(manager.getState().ambience).toBe(track);
      expect(manager.getState().isPlaying).toBe(true);
    }

    // Adjust volume & verify persistence in localStorage
    manager.setBgmVolume(0.62);
    expect(manager.getState().bgmVolume).toBeCloseTo(0.62, 2);

    const saved = JSON.parse(storage.getItem(AUDIO_STORAGE_KEY) || '{}') as Record<string, unknown>;
    expect(saved.ambience).toBe('co_cam_thien');
    expect(saved.bgmEnabled).toBe(true);
    expect(saved.bgmVolume).toBeCloseTo(0.62, 2);

    // Arm 15-minute sleep timer and verify clean auto-stop on expiry
    manager.setSleepTimer(15);
    expect(manager.getState().sleepTimerMinutes).toBe(15);
    expect(manager.getState().sleepTimerEndsAt).not.toBeNull();

    vi.advanceTimersByTime(15 * 60 * 1000 + 50);
    expect(manager.getState().isPlaying).toBe(false);
    expect(manager.getState().bgmEnabled).toBe(false);
    expect(manager.getState().sleepTimerMinutes).toBe(0);
    expect(manager.getState().sleepTimerEndsAt).toBeNull();

    // Verify clean restart & manual turn-off
    manager.setBgmEnabled(true);
    expect(manager.getState().isPlaying).toBe(true);
    manager.setBgmEnabled(false);
    expect(manager.getState().isPlaying).toBe(false);
  });

  it('3. Handles missing AudioContext (SSR / headless jsdom) safely without throwing', () => {
    const fakeWindowNoAudio = {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(globalThis, 'window', {
      value: fakeWindowNoAudio,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });

    const synth = new BuddhistZenSynth();
    expect(synth.start('chuong_chua', 0.4)).toBe(false);
    expect(() => synth.stop(true)).not.toThrow();
    expect(() => synth.playSfx('click', 0.5)).not.toThrow();

    const manager = new ZenAudioManager();
    expect(manager.getState().audioSupported).toBe(false);
    expect(() => manager.setBgmEnabled(true)).not.toThrow();
    expect(() => manager.setAmbience('chuong_xoay')).not.toThrow();
    expect(() => manager.setBgmVolume(0.5)).not.toThrow();
    expect(() => manager.setSleepTimer(30)).not.toThrow();
    expect(() => manager.playSfx('complete')).not.toThrow();
    expect(manager.getState().isPlaying).toBe(false);
  });

  it('4. Renders subtle hidden SVG/CSS watermarks and Buddhist Zen SoundControlBar cleanly for SSR & print safety', () => {
    const backdropHtml = renderToStaticMarkup(<RoyalPageBackdropWatermark />);
    // Zero inline SVG DOM nodes for the full-page repeating pattern (uses CSS data-URI `.royal-jali-lattice`)
    expect(backdropHtml).not.toContain('<svg');
    expect(backdropHtml).toContain('royal-jali-lattice');
    expect(backdropHtml).toContain('pointer-events-none');
    expect(backdropHtml).toContain('print:hidden');
    expect(backdropHtml).toContain('data-export-ignore="true"');
    expect(backdropHtml).toContain('contain:layout paint');

    const focalHtml = renderToStaticMarkup(
      <>
        <ThienBanMandalaWatermark />
        <TuongVanCornerWatermark position="top-left" />
        <RoyalCornerFiligree position="bottom-right" />
        <AudioProvider>
          <SoundControlBar effectsEnabled={true} onToggleEffects={() => {}} />
        </AudioProvider>
      </>,
    );
    expect(focalHtml).toContain('aria-hidden="true"');
    expect(focalHtml).toContain('print:hidden');
    expect(focalHtml).toContain('mandala-zen-motion');
    expect(focalHtml).toContain('nhạc thiền tĩnh tâm Phật giáo');
  });
});
