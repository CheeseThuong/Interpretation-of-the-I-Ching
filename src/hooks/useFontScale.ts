import { useEffect, useState } from 'react';

export type FontScale = 'sm' | 'md' | 'lg';

const STORAGE_KEY = 'chudich_font_scale';

function readInitialFontScale(): FontScale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'sm' || saved === 'md' || saved === 'lg') return saved;
  } catch {
    // ignore storage errors
  }
  return 'md';
}

export function useFontScale() {
  const [fontScale, setFontScale] = useState<FontScale>(readInitialFontScale);

  useEffect(() => {
    document.documentElement.dataset.fontScale = fontScale;
    try {
      localStorage.setItem(STORAGE_KEY, fontScale);
    } catch {
      // ignore storage errors
    }
  }, [fontScale]);

  const cycleFontScale = () => {
    setFontScale((prev) => (prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'));
  };

  return { fontScale, setFontScale, cycleFontScale };
}
