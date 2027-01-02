import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  zenAudioManager,
  type AudioSourceMode,
  type SfxKind,
  type SleepTimerMinutes,
  type ZenAmbienceId,
  type ZenAudioState,
} from '@/lib/audio/zenAudioManager';

interface AudioContextValue {
  audio: ZenAudioState;
  setBgmEnabled: (enabled: boolean) => void;
  setSourceMode: (mode: AudioSourceMode) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  toggleShuffle: () => void;
  clearFallbackNotice: () => void;
  setSfxEnabled: (enabled: boolean) => void;
  setAmbience: (id: ZenAmbienceId) => void;
  setBgmVolume: (vol: number) => void;
  setSfxVolume: (vol: number) => void;
  setSleepTimer: (minutes: SleepTimerMinutes) => void;
  playSfx: (kind: SfxKind) => void;
}

const AudioContext = createContext<AudioContextValue | null>(null);

/**
 * Mounted once at App Root (`App.tsx`) so Buddhist Zen meditation audio (YouTube Playlist
 * + BuddhistZenSynth fallback) never interrupts or reloads when users navigate between pages/tabs,
 * while strictly honoring Chrome & iOS Safari Autoplay Policies.
 */
export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [audio, setAudio] = useState<ZenAudioState>(() => zenAudioManager.getState());

  useEffect(() => {
    const unsub = zenAudioManager.subscribe(setAudio);
    const unbindGesture = zenAudioManager.bindAutoplayResumeGesture();
    return () => {
      unsub();
      unbindGesture();
    };
  }, []);

  const value = useMemo<AudioContextValue>(
    () => ({
      audio,
      setBgmEnabled: (enabled) => zenAudioManager.setBgmEnabled(enabled),
      setSourceMode: (mode) => zenAudioManager.setSourceMode(mode),
      nextTrack: () => zenAudioManager.nextTrack(),
      previousTrack: () => zenAudioManager.previousTrack(),
      toggleShuffle: () => zenAudioManager.toggleShuffle(),
      clearFallbackNotice: () => zenAudioManager.clearFallbackNotice(),
      setSfxEnabled: (enabled) => zenAudioManager.setSfxEnabled(enabled),
      setAmbience: (id) => zenAudioManager.setAmbience(id),
      setBgmVolume: (vol) => zenAudioManager.setBgmVolume(vol),
      setSfxVolume: (vol) => zenAudioManager.setSfxVolume(vol),
      setSleepTimer: (minutes) => zenAudioManager.setSleepTimer(minutes),
      playSfx: (kind) => zenAudioManager.playSfx(kind),
    }),
    [audio],
  );

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useZenAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (ctx) return ctx;
  // Safe fallback if a component is rendered outside AudioProvider (e.g., unit tests)
  return {
    audio: zenAudioManager.getState(),
    setBgmEnabled: (enabled) => zenAudioManager.setBgmEnabled(enabled),
    setSourceMode: (mode) => zenAudioManager.setSourceMode(mode),
    nextTrack: () => zenAudioManager.nextTrack(),
    previousTrack: () => zenAudioManager.previousTrack(),
    toggleShuffle: () => zenAudioManager.toggleShuffle(),
    clearFallbackNotice: () => zenAudioManager.clearFallbackNotice(),
    setSfxEnabled: (enabled) => zenAudioManager.setSfxEnabled(enabled),
    setAmbience: (id) => zenAudioManager.setAmbience(id),
    setBgmVolume: (vol) => zenAudioManager.setBgmVolume(vol),
    setSfxVolume: (vol) => zenAudioManager.setSfxVolume(vol),
    setSleepTimer: (minutes) => zenAudioManager.setSleepTimer(minutes),
    playSfx: (kind) => zenAudioManager.playSfx(kind),
  };
}
