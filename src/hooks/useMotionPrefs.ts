import { useEffect, useState } from 'react';

const MOTION_STORAGE_KEY = 'chudich_effects_enabled_v7';

function readInitialEffectsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = localStorage.getItem(MOTION_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export function useMotionPrefs() {
  const [effectsEnabled, setEffectsEnabled] = useState<boolean>(readInitialEffectsEnabled);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.effects = effectsEnabled ? 'on' : 'off';
    try {
      localStorage.setItem(MOTION_STORAGE_KEY, String(effectsEnabled));
    } catch {
      // ignore storage errors
    }
  }, [effectsEnabled]);

  const toggleEffects = () => setEffectsEnabled((v) => !v);

  return { effectsEnabled, setEffectsEnabled, toggleEffects };
}

